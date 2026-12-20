import { supabase } from "@/integrations/supabase/client";
import type { QueueBatch, QueueUpdate } from "./chapter-publisher";
import { queueLock, readQueue, type QueueKey } from "./chapter-journal";
import workerUrl from "./chapter-publisher.worker.ts?worker&url";

export { discardBatch } from "./chapter-journal";

export async function resumeQueue(owner: string, scope: string, waiting: () => void) {
  const key: QueueKey = [owner, scope];
  if (!navigator.locks || !globalThis.indexedDB) return [];
  const timer = setTimeout(waiting, 500);
  try {
    return await navigator.locks.request(queueLock(key), () => readQueue(key));
  } finally {
    clearTimeout(timer);
  }
}

async function publisher() {
  if (!navigator.serviceWorker || !navigator.locks || !globalThis.indexedDB) return;
  const url = new URL(workerUrl, location.href);
  if (url.origin !== location.origin) return;
  const registration = await navigator.serviceWorker.register(url, {
    scope: new URL("./chapter-publisher/", url).pathname,
    type: import.meta.env.DEV ? "module" : "classic",
  });
  const worker = registration.installing ?? registration.waiting ?? registration.active;
  if (!worker || worker.scriptURL !== url.href) return;
  if (worker.state !== "activated")
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("worker timeout")), 8000);
      worker.addEventListener("statechange", () => {
        if (worker.state === "activated" || worker.state === "redundant") {
          clearTimeout(timer);
          resolve();
        }
      });
    });
  return worker.state === "activated" ? worker : undefined;
}

export async function handOff(
  owner: string,
  scope: string,
  jobs: QueueBatch[],
  update: (e: QueueUpdate) => void,
  notice: (text: string) => void,
  append: { current: ((job: QueueBatch) => void) | null },
) {
  const worker = await publisher().catch(() => undefined);
  if (!worker) return false;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session || session.user.id !== owner) throw new Error("Confira sua sessão antes de enviar.");
  const key: QueueKey = [owner, scope];
  const { port1, port2 } = new MessageChannel();
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, next) => {
    port1.postMessage({ type: "session", token: next?.user.id === owner ? next.access_token : "" });
  });
  const outstanding = new Set<string>();
  return new Promise<boolean>((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout>;
    function watch() {
      clearTimeout(timer);
      timer = setTimeout(() => {
        port1.close();
        reject(new Error("Sem resposta do navegador. Reabra a fila para conferir o progresso."));
      }, 120000);
    }
    port1.onmessage = ({ data }) => {
      watch();
      if (data.type === "ready") {
        if (data.id) outstanding.delete(data.id);
        if (!outstanding.size)
          notice(
            "Fila salva neste aparelho. Você pode fechar o app. Se o navegador interromper o envio, volte aqui para continuar.",
          );
      }
      if (data.type === "deferred")
        notice("A pasta adicional ainda não foi salva. Mantenha a tela aberta.");
      if (data.type === "update") update(data.update);
      if (["done", "fallback", "error"].includes(data.type)) {
        clearTimeout(timer);
        port1.close();
        if (data.type === "error") reject(new Error(data.message));
        else resolve(data.type === "done");
      }
    };
    worker.postMessage({ key, jobs, token: session.access_token }, [port2]);
    append.current = (job) => {
      outstanding.add(job.id);
      port1.postMessage({ type: "append", job });
    };
    watch();
  }).finally(() => {
    append.current = null;
    subscription.unsubscribe();
    port1.close();
  });
}
