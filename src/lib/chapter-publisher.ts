import { listChapterNumbers, saveChapter, uploadImagesInParallel } from "./catalog-admin";
import { numberConflict, parseChapterNumber, type ImportReport } from "./chapter-import";
import type { supabase } from "@/integrations/supabase/client";

type QueueChapterStatus = "queued" | "uploading" | "saving" | "published" | "draft" | "error";
export type QueueMode = "published" | "draft";
export type WorkOption = { id: string; title: string; scan_id: string | null };

export type QueueChapter = {
  id: string;
  label: string;
  number: string;
  title: string;
  files: File[];
  urls: Array<string | null>;
  uploaded: number;
  scheduledAt?: string;
  checks?: string[];
  chapterId?: string;
  status: QueueChapterStatus;
  progress: string;
  error: string;
};

export type QueueBatch = {
  restored?: boolean;
  queuedAt?: number;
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

export type QueueUpdate =
  | { batchId: string; chapterId: string; change: Partial<QueueChapter> }
  | { batchId: string; change: Partial<QueueBatch> };

export async function publishBatch(
  input: QueueBatch,
  notify: (update: QueueUpdate) => void,
  background?: {
    client: typeof supabase;
    token: () => string;
    save: (chapter: QueueChapter) => Promise<void>;
  },
) {
  const snapshot = { ...input, chapters: input.chapters.map((chapter) => ({ ...chapter })) };
  function patchBatch(batchId: string, change: Partial<QueueBatch>) {
    notify({ batchId, change });
  }
  function patchChapter(batchId: string, chapterId: string, change: Partial<QueueChapter>) {
    Object.assign(
      snapshot.chapters.find((ch) => ch.id === chapterId)!,
      change,
    );
    notify({ batchId, chapterId, change });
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
        4,
        background && {
          client: background.client,
          token: background.token,
          checkpoint: async (pages) => {
            for (const { index, url } of pages) urls[missing[index]!.index] = url;
            if (pages.length) {
              patch({ urls: [...urls] });
              await background.save(chapter);
            }
          },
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
          published_at: chapter.scheduledAt
            ? new Date(chapter.scheduledAt).toISOString()
            : new Date().toISOString(),
        },
        urls,
        chapter.chapterId,
        background?.client,
        background &&
          (async (id) => {
            patch({ chapterId: id });
            await background.save(chapter);
          }),
      );
      patch({ status: batch.mode, files: [], progress: "", error: "" });
    } catch (cause) {
      const source = cause as { code?: string; chapterId?: string };
      if (background && /fetch|network|timeout|aborted/i.test(String((cause as Error)?.message))) {
        await background.save(chapter);
        throw cause;
      }
      patch({
        ...(source.chapterId ? { chapterId: source.chapterId } : {}),
        status: "error",
        progress: "",
        error:
          source.code === "42501"
            ? "Reserva alterada. Confira a guilda responsável antes de retomar."
            : source.code === "23505"
            ? "Esse número já existe na obra. Confira o número e tente novamente."
            : "Não foi possível salvar o capítulo. As páginas enviadas foram preservadas. Tente novamente.",
      });
    }
  }

  async function processBatch(batch: QueueBatch) {
    patchBatch(batch.id, { status: "processing", error: "" });
    // Recheck after edits, other batches and concurrent admin sessions.
    let existing;
    try {
      existing = await listChapterNumbers(batch.workId, background?.client);
    } catch (cause) {
      if ((cause as {code?:string})?.code!=="42501") throw cause;
      patchBatch(batch.id,{status:"partial",error:"Sem acesso à obra. Confira o ADM ou a guilda responsável."});
      return;
    }
    const used = new Set<number>();
    for (const chapter of batch.chapters) {
      if (chapter.status === "published" || chapter.status === "draft") continue;
      if (background && globalThis.navigator?.onLine === false) throw new Error("Sem conexão.");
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
      await background?.save(chapter);
    }
    const finished = batch;
    const errors = finished.chapters.filter((chapter) => chapter.status === "error").length;
    patchBatch(batch.id, {
      status: errors ? "partial" : "completed",
      error: errors
        ? `${errors} capítulo(s) precisam de atenção. Os concluídos foram preservados.`
        : "",
    });
  }

  await processBatch(snapshot);
}
