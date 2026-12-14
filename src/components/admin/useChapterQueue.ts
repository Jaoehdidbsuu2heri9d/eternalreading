import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { listChapterNumbers, saveChapter, uploadImagesInParallel } from "@/lib/catalog-admin";
import {
  numberConflict,
  parseChapterNumber,
  prepareChapterFolder,
  type ImportReport,
} from "@/lib/chapter-import";

type QueueChapterStatus = "queued" | "uploading" | "saving" | "published" | "draft" | "error";
export type QueueMode = "published" | "draft";
export type WorkOption = { id: string; title: string; scan_id: string | null };

type QueueChapter = {
  id: string;
  label: string;
  number: string;
  title: string;
  files: File[];
  urls: Array<string | null>;
  uploaded: number;
  chapterId?: string;
  status: QueueChapterStatus;
  progress: string;
  error: string;
};

type QueueBatch = {
  id: string;
  workId: string;
  workTitle: string;
  scanId: string | null;
  folderName: string;
  mode: QueueMode;
  status: "queued" | "processing" | "completed" | "partial";
  chapters: QueueChapter[];
  report: ImportReport;
  error: string;
};

function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** Both admin screens keep their own queue, including page URLs for partial retries. */
export function useChapterQueue() {
  const qc = useQueryClient();
  const folderInput = useRef<HTMLInputElement>(null);
  const [batches, setBatches] = useState<QueueBatch[]>([]);
  const batchesRef = useRef<QueueBatch[]>([]);
  const runningRef = useRef(false);
  const preparingRef = useRef<Promise<void> | null>(null);
  const [running, setRunning] = useState(false);
  const [preparing, setPreparing] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [emptyReport, setEmptyReport] = useState<ImportReport | null>(null);

  function commit(update: (current: QueueBatch[]) => QueueBatch[]) {
    const next = update(batchesRef.current);
    batchesRef.current = next;
    setBatches(next);
  }

  function patchBatch(batchId: string, patch: Partial<QueueBatch>) {
    commit((current) =>
      current.map((batch) => (batch.id === batchId ? { ...batch, ...patch } : batch)),
    );
  }

  function patchChapter(batchId: string, chapterId: string, patch: Partial<QueueChapter>) {
    commit((current) =>
      current.map((batch) =>
        batch.id !== batchId
          ? batch
          : {
              ...batch,
              chapters: batch.chapters.map((chapter) =>
                chapter.id === chapterId ? { ...chapter, ...patch } : chapter,
              ),
            },
      ),
    );
  }

  function updateChapter(
    batchId: string,
    chapterId: string,
    patch: Partial<Pick<QueueChapter, "number" | "title">>,
  ) {
    patchChapter(batchId, chapterId, { ...patch, error: "" });
  }

  function chooseFolder() {
    const input = folderInput.current;
    if (!input) return;
    input.setAttribute("webkitdirectory", "");
    input.setAttribute("directory", "");
    input.click();
  }

  function addFolder(
    e: React.ChangeEvent<HTMLInputElement>,
    work: WorkOption | undefined,
    mode: QueueMode,
    replace = false,
  ) {
    const files = Array.from(e.currentTarget.files ?? []);
    e.currentTarget.value = "";
    if (!files.length || preparingRef.current) return;
    if (!work) {
      setError("Selecione primeiro a obra que receberá os capítulos.");
      return;
    }

    preparingRef.current = prepareBatch(files, work, mode, replace);
    return preparingRef.current;
  }

  async function prepareBatch(files: File[], work: WorkOption, mode: QueueMode, replace: boolean) {
    setPreparing("Conferindo capítulos…");
    setError(null);
    setEmptyReport(null);
    try {
      const existing = await listChapterNumbers(work.id);
      const reserved = new Set<number>();
      if (!replace) {
        for (const batch of batchesRef.current) {
          if (batch.workId !== work.id) continue;
          for (const chapter of batch.chapters) {
            const number = parseChapterNumber(chapter.number);
            if (number !== null) reserved.add(number);
          }
        }
      }
      const { chapters, report } = await prepareChapterFolder(
        files,
        existing,
        reserved,
        (done, total) => setPreparing(`Conferindo páginas: ${done} de ${total}…`),
      );
      if (!chapters.length) {
        setEmptyReport(report);
        return;
      }
      const batch: QueueBatch = {
        id: newId(),
        workId: work.id,
        workTitle: work.title,
        scanId: work.scan_id,
        folderName: files[0]?.webkitRelativePath?.split("/")[0] || "Pasta selecionada",
        mode,
        status: "queued",
        chapters: chapters.map((chapter) => ({
          ...chapter,
          id: newId(),
          status: "queued",
          uploaded: 0,
          progress: "",
          error: "",
        })),
        report,
        error: "",
      };
      commit((current) => (replace ? [batch] : [...current, batch]));
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível conferir a pasta e os capítulos da obra. Tente novamente.",
      );
    } finally {
      preparingRef.current = null;
      setPreparing("");
    }
  }

  async function sendChapter(batch: QueueBatch, chapter: QueueChapter, number: number) {
    const patch = (change: Partial<QueueChapter>) => patchChapter(batch.id, chapter.id, change);
    const urls = [...chapter.urls];
    const missing = chapter.files.flatMap((file, index) => (urls[index] ? [] : [{ file, index }]));
    if (missing.length) {
      patch({ status: "uploading", error: "", progress: "Preparando páginas…" });
      const previous = urls.length - missing.length;
      let lastUpdate = 0;
      const results = await uploadImagesInParallel(
        `chapters/${batch.workId}`,
        missing.map((entry) => entry.file),
        (done, total, uploaded) => {
          const now = Date.now();
          if (done < total && now - lastUpdate < 150) return;
          lastUpdate = now;
          patch({
            uploaded: previous + uploaded,
            progress: `Enviando páginas: ${done} de ${total}`,
          });
        },
      );
      results.forEach((result, index) => {
        urls[missing[index]!.index] = result.url;
      });
      const failedIndex = results.findIndex((result) => !result.url);
      if (failedIndex >= 0) {
        const file = missing[failedIndex]!.file;
        patch({
          urls,
          status: "error",
          progress: "",
          error: `${file.name}: ${results[failedIndex]!.error ?? "Falha no envio."} Tente novamente para enviar só as páginas pendentes.`,
        });
        return;
      }
    }
    if (!urls.length || !urls.every((url): url is string => !!url)) {
      patch({ status: "error", error: "Faltam páginas neste capítulo." });
      return;
    }

    patch({ urls, status: "saving", progress: "Salvando capítulo…" });
    try {
      await saveChapter(
        batch.workId,
        null,
        {
          number,
          title: chapter.title.trim() || null,
          volume: null,
          scan_id: batch.scanId,
          status: batch.mode,
          published_at: new Date().toISOString(),
        },
        urls,
        chapter.chapterId,
      );
      patch({ status: batch.mode, files: [], progress: "", error: "" });
    } catch (cause) {
      const source = cause as { code?: string; chapterId?: string };
      patch({
        ...(source.chapterId ? { chapterId: source.chapterId } : {}),
        status: "error",
        progress: "",
        error:
          source.code === "23505"
            ? "Esse número já existe na obra. Confira o número e tente novamente."
            : "Não foi possível salvar o capítulo. As páginas enviadas foram preservadas. Tente novamente.",
      });
    }
  }

  async function processBatch(batch: QueueBatch) {
    patchBatch(batch.id, { status: "processing", error: "" });
    // Recheck after edits, other batches and concurrent admin sessions.
    const existing = await listChapterNumbers(batch.workId);
    const used = new Set<number>();
    for (const chapter of batch.chapters) {
      if (chapter.status === "published" || chapter.status === "draft") continue;
      const number = parseChapterNumber(chapter.number);
      if (number === null) {
        patchChapter(batch.id, chapter.id, {
          status: "error",
          error: "Use um número de 0 a 100000 com até duas casas decimais.",
        });
        continue;
      }
      const conflict = numberConflict(existing, number, chapter.chapterId);
      if (conflict || used.has(number)) {
        patchChapter(batch.id, chapter.id, {
          status: "error",
          error: `Capítulo ${number}: ${conflict ?? "número repetido no lote"}. Confira o número antes de tentar novamente.`,
        });
        continue;
      }
      used.add(number);
      await sendChapter(batch, chapter, number);
    }
    const finished = batchesRef.current.find((item) => item.id === batch.id)!;
    const errors = finished.chapters.filter((chapter) => chapter.status === "error").length;
    patchBatch(batch.id, {
      status: errors ? "partial" : "completed",
      error: errors
        ? `${errors} capítulo(s) precisam de atenção. Os concluídos foram preservados.`
        : "",
    });
  }

  async function processQueue(mode?: QueueMode) {
    if (runningRef.current) return;
    runningRef.current = true;
    setRunning(true);
    setError(null);
    try {
      if (mode) {
        commit((current) =>
          current.map((batch) =>
            batch.status === "partial" ? { ...batch, status: "queued" } : batch,
          ),
        );
      }
      while (true) {
        // A large folder selected during the last upload may still be under inspection.
        if (preparingRef.current) await preparingRef.current;
        const batch = batchesRef.current.find((entry) => entry.status === "queued");
        if (!batch) break;
        try {
          await processBatch(mode ? { ...batch, mode } : batch);
        } catch {
          patchBatch(batch.id, {
            status: "partial",
            error: "Não foi possível concluir o lote. Confira a conexão e tente novamente.",
          });
        }
      }
      return batchesRef.current.every(
        (batch) => batch.status === "completed" && !batch.report.issues.length,
      );
    } finally {
      runningRef.current = false;
      setRunning(false);
      for (const key of [
        "admin-chapters",
        "admin-works",
        "chapters",
        "pages",
        "updates",
        "catalog",
        "radar",
        "admin-logs",
      ]) {
        void qc.invalidateQueries({ queryKey: [key] });
      }
    }
  }

  function retryBatch(batchId: string) {
    patchBatch(batchId, { status: "queued", error: "" });
    void processQueue();
  }

  function removeBatch(batchId: string) {
    if (runningRef.current) return;
    commit((current) => current.filter((batch) => batch.id !== batchId));
  }

  return {
    batches,
    running,
    preparing,
    error,
    emptyReport,
    folderInput,
    chooseFolder,
    addFolder,
    updateChapter,
    processQueue,
    retryBatch,
    removeBatch,
  };
}
