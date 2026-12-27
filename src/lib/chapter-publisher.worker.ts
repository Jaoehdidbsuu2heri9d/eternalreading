import { runChapterLanes } from "./chapter-lanes";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { publishBatch, type QueueBatch } from "./chapter-publisher";
import {
  checkpoint,
  discardBatch,
  queueLock,
  pauseBatch,
  readQueue,
  stage,
  type QueueKey,
} from "./chapter-journal";

type Task = { key: QueueKey; jobs: QueueBatch[]; token: string };
type WorkEvent = MessageEvent<Task> & { waitUntil: (task: Promise<void>) => void };

// An isolated service worker. No fetch interceptor, refresh token or stored login.
async function run({ key, jobs, token }: Task, port: MessagePort) {
  let expired = false;
  const client = createClient<Database>(
    import.meta.env["VITE_SUPABASE_URL"]!,
    import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"]!,
    {
      global: {
        fetch: async (input, init) => {
          const response = await fetch(input, { ...init, signal: AbortSignal.timeout?.(60000) });
          if (response.status === 401) expired = true;
          return response;
        },
      },
      accessToken: async () => token,
    },
  );
  const heartbeat = setInterval(() => port.postMessage({ type: "alive" }), 10000);
  try {
    await navigator.locks.request(queueLock(key), { ifAvailable: true }, async (lock) => {
      if (!lock) throw new Error("Outra janela já está enviando. Reabra a fila para acompanhar.");
      // Resume requests carry no files. Only the lock holder can load the latest checkpoints.
      if (!jobs.length) {
        jobs = (await readQueue(key)).filter((job) => job.status === "processing");
        for (const job of jobs)
          port.postMessage({ type: "update", update: { batchId: job.id, change: job } });
      } else {
        try {
          await stage(key, jobs);
        } catch {
          port.postMessage({ type: "fallback" });
          return;
        }
      }
      // New folders can arrive while the first batch is uploading.
      let interrupted = !navigator.onLine;
      await runChapterLanes(
        jobs,
        async (job) => {
          if (interrupted) return;
          let complete = false;
          const report = (update: unknown) => port.postMessage({ type: "update", update });
          try {
            await publishBatch(
              job,
              (event) => {
                if (!("chapterId" in event) && event.change.status === "completed") complete = true;
                report(event);
              },
              { client, token: () => token, save: (chapter) => checkpoint(key, job.id, chapter) },
            );
            if (complete) await discardBatch(...key, job.id);
            else if (!navigator.onLine || !token || expired) interrupted = true;
            else await pauseBatch(key, job);
          } catch (error) {
            if (
              !navigator.onLine ||
              !token ||
              expired ||
              /fetch|network|timeout|aborted/i.test(String((error as Error)?.message))
            ) {
              interrupted = true;
              return;
            }
            await pauseBatch(key, job);
            report({
              batchId: job.id,
              change: {
                status: "partial",
                error: "Envio interrompido. Confira a conexão e a sessão para retomar.",
              },
            });
          }
        },
        (add) => {
          port.onmessage = ({ data }) => {
            if (data.type === "ping") port.postMessage({ type: "alive" });
            if (data.type === "session") token = data.token;
            if (data.type === "append") {
              const job: QueueBatch = data.job;
              add(
                job,
                stage(key, [job])
                  .then(() => {
                    port.postMessage({ type: "ready", id: job.id });
                    return job;
                  })
                  .catch(() => {
                    port.postMessage({ type: "deferred" });
                    return null;
                  }),
              );
            }
          };
          port.postMessage({ type: "ready" });
        },
      );
      port.postMessage({ type: interrupted ? "interrupted" : "done" });
      port.close();
    });
  } catch (error) {
    port.postMessage({
      type: "error",
      message: error instanceof Error ? error.message : "Falha no envio.",
    });
  } finally {
    clearInterval(heartbeat);
  }
}
self.addEventListener("message", ((event: WorkEvent) => {
  if (event.origin !== self.location.origin || !event.ports[0]) return;
  event.waitUntil(run(event.data, event.ports[0]));
}) as EventListener);
