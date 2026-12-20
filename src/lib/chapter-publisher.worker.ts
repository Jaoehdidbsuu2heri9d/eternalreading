import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { publishBatch, type QueueBatch } from "./chapter-publisher";
import { checkpoint, discardBatch, queueLock, stage, type QueueKey } from "./chapter-journal";

type Task = { key: QueueKey; jobs: QueueBatch[]; token: string };
type WorkEvent = MessageEvent<Task> & { waitUntil: (task: Promise<void>) => void };

// An isolated service worker. No fetch interceptor, refresh token or stored login.
async function run({ key, jobs, token }: Task, port: MessagePort) {
  const client = createClient<Database>(
    import.meta.env["VITE_SUPABASE_URL"]!,
    import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"]!,
    {
      accessToken: async () => token,
    },
  );
  try {
    await navigator.locks.request(queueLock(key), { ifAvailable: true }, async (lock) => {
      if (!lock) throw new Error("Outra janela já está enviando. Reabra a fila para acompanhar.");
      try {
        await stage(key, jobs);
      } catch {
        port.postMessage({ type: "fallback" });
        return;
      }
      // New folders can arrive while the first batch is uploading.
      const queue = jobs.map((job) => Promise.resolve<QueueBatch | null>(job));
      port.onmessage = ({ data }) => {
        if (data.type === "session") token = data.token;
        if (data.type === "append") {
          const job: QueueBatch = data.job;
          queue.push(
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
      for (const pending of queue) {
        const job = await pending;
        if (!job) continue;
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
        } catch {
          report({
            batchId: job.id,
            change: {
              status: "partial",
              error: "Envio interrompido. Confira a conexão e a sessão para retomar.",
            },
          });
        }
      }
      port.postMessage({ type: "done" });
      port.close();
    });
  } catch (error) {
    port.postMessage({
      type: "error",
      message: error instanceof Error ? error.message : "Falha no envio.",
    });
  }
}
self.addEventListener("message", ((event: WorkEvent) => {
  if (event.origin !== self.location.origin || !event.ports[0]) return;
  event.waitUntil(run(event.data, event.ports[0]));
}) as EventListener);
