import { holdUpdate } from "@/lib/silent-update";
import { runChapterLanes } from "@/lib/chapter-lanes";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { listChapterNumbers } from "@/lib/catalog-admin";
import { parseChapterNumber, prepareChapterFolder, type ImportReport } from "@/lib/chapter-import";

import {
  publishBatch,
  type QueueBatch,
  type QueueChapter,
  type QueueMode,
  type WorkOption,
  type QueueUpdate,
} from "@/lib/chapter-publisher";
export type { QueueMode, WorkOption } from "@/lib/chapter-publisher";
import { resumeQueue, handOff, discardBatch } from "@/lib/chapter-background";
import { useSession } from "@/hooks/useAuth";

function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** Both admin screens keep their own queue, including page URLs for partial retries. */
export function useChapterQueue(scope = "multi") {
  const { user } = useSession();
  const owner = user?.id;
  const [notice, setNotice] = useState("");
  const [restored, setRestored] = useState("");
  const identity = owner ? owner + ":" + scope : "";
  const recovering = !identity || restored !== identity;
  const append = useRef<((job: QueueBatch) => void) | null>(null);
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

  const restart = useEffectEvent(() => void processQueue(undefined, true));
  const [snapshot, setSnapshot] = useState<{ identity: string; jobs: QueueBatch[] }>();
  useEffect(() => {
    if (!owner) return;
    let live = true;

    void resumeQueue(owner, scope, (jobs) => {
      if (live) {
        setSnapshot({ identity, jobs });
        setNotice("Envio em segundo plano em andamento. Você pode sair desta tela.");
      }
    })
      .then((saved) => {
        if (!live) return;
        setSnapshot(undefined);
        batchesRef.current = saved;
        setBatches(saved);
        if (saved.some((job) => job.status === "processing")) {
          restart();
        } else if (saved.length) {
          setNotice("Fila recuperada neste aparelho. Confira os capítulos e continue o envio.");
        } else setNotice("");
      })
      .catch(() => {
        if (live) {
          batchesRef.current = [];
          setBatches([]);
          setNotice("Armazenamento local indisponível. Mantenha a tela aberta durante o envio.");
        }
      })
      .finally(() => {
        if (live) setRestored(identity);
      });
    return () => {
      live = false;
    };
  }, [owner, scope, identity]);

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
    patch: Partial<Pick<QueueChapter, "number" | "title" | "scheduledAt">>,
  ) {
    patchChapter(batchId, chapterId, { ...patch, error: "" });
  }

  function schedule(start: number, interval: number, batchId?: string) {
    if (runningRef.current) return;
    let i = 0;
    commit((current) =>
      current.map((batch) =>
        batchId && batch.id !== batchId
          ? batch
          : {
              ...batch,
              chapters: batch.chapters.map((ch) =>
                ch.status === "draft" || ch.status === "published"
                  ? ch
                  : {
                      ...ch,
                      scheduledAt: start
                        ? new Date(start + i++ * interval * 60000).toISOString()
                        : "",
                    },
              ),
            },
      ),
    );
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
    plan?: { start: number; interval: number },
  ) {
    const files = Array.from(e.currentTarget.files ?? []);
    e.currentTarget.value = "";
    if (!files.length || preparingRef.current) return;
    if (!work) {
      setError("Selecione primeiro a obra que receberá os capítulos.");
      return;
    }

    preparingRef.current = prepareBatch(files, work, mode, replace, plan);
    return preparingRef.current;
  }

  async function prepareBatch(
    files: File[],
    work: WorkOption,
    mode: QueueMode,
    replace: boolean,
    plan?: { start: number; interval: number },
  ) {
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
      if (
        plan &&
        (!Number.isFinite(plan.start) ||
          plan.start <= Date.now() ||
          !Number.isInteger(plan.interval) ||
          plan.interval < 0 ||
          plan.interval > 43200 ||
          plan.start + (chapters.length - 1) * plan.interval * 60000 > 253402300799000)
      ) {
        throw new Error("Escolha uma data futura e um intervalo de 0 a 43.200 minutos.");
      }
      const batch: QueueBatch = {
        queuedAt: Date.now(),
        id: newId(),
        workId: work.id,
        workTitle: work.title,
        scanId: work.scan_id,
        folderName: files[0]?.webkitRelativePath?.split("/")[0] || "Pasta selecionada",
        mode,
        status: "queued",
        chapters: chapters.map((chapter, index) => ({
          ...chapter,
          scheduledAt: plan
            ? new Date(plan.start + index * plan.interval * 60000).toISOString()
            : "",
          id: newId(),
          status: "queued",
          uploaded: 0,
          progress: "",
          error: "",
        })),
        report,
        error: "",
      };
      if (replace && owner)
        for (const old of batchesRef.current) await discardBatch(owner, scope, old.id);
      commit((current) => (replace ? [batch] : [...current, batch]));
      if (runningRef.current) {
        setNotice("Aguarde a confirmação da nova pasta antes de sair.");
        append.current?.(batch);
      }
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

  async function processQueue(mode?: QueueMode, resume = false) {
    if (runningRef.current) return;
    const releaseUpdate = holdUpdate();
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
        const jobs = batchesRef.current
          .filter((entry) => entry.status === "queued" || (resume && entry.status === "processing"))
          .map((batch) => (mode ? { ...batch, mode } : batch));
        if (!jobs.length) break;
        function update(event: QueueUpdate) {
          if ("chapterId" in event) patchChapter(event.batchId, event.chapterId, event.change);
          else patchBatch(event.batchId, event.change);
        }
        try {
          setNotice("Preparando o envio. Aguarde antes de fechar o app.");
          const pending = resume ? [] : jobs;
          resume = false;
          const handed = owner && (await handOff(owner, scope, pending, update, setNotice, append));
          if (!handed) {
            setNotice("Segundo plano indisponível. Mantenha esta tela aberta até terminar.");
            try {
              await runChapterLanes(
                jobs,
                async (job) => {
                  try {
                    await publishBatch(job, update);
                    if (
                      owner &&
                      batchesRef.current.find((b) => b.id === job.id)?.status === "completed"
                    )
                      await discardBatch(owner, scope, job.id);
                  } catch {
                    patchBatch(job.id, {
                      status: "partial",
                      error: "Confira a conexão e tente novamente.",
                    });
                  }
                },
                (add) => {
                  append.current = add;
                },
              );
            } finally {
              append.current = null;
            }
          }
        } catch (cause) {
          for (const job of jobs) {
            const current = batchesRef.current.find((b) => b.id === job.id);
            if (current?.status !== "completed")
              patchBatch(job.id, {
                status: "partial",
                error:
                  cause instanceof Error ? cause.message : "Confira a conexão e tente novamente.",
              });
          }
        }
      }
      return batchesRef.current.every(
        (batch) => batch.status === "completed" && !batch.report.issues.length,
      );
    } finally {
      setNotice("");
      releaseUpdate();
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
    if (owner)
      void discardBatch(owner, scope, batchId).catch(() =>
        setError("Não foi possível limpar a cópia local."),
      );
    commit((current) => current.filter((batch) => batch.id !== batchId));
  }

  return {
    batches: recovering ? (snapshot?.identity === identity ? snapshot.jobs : []) : batches,
    running: running || recovering,
    preparing: recovering ? "Conferindo envios anteriores…" : preparing,
    notice: preparing && running ? "Aguarde a confirmação da nova pasta antes de sair." : notice,
    error,
    emptyReport,
    folderInput,
    chooseFolder,
    addFolder,
    updateChapter,
    schedule,
    processQueue,
    retryBatch,
    removeBatch,
  };
}
