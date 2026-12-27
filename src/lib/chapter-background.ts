import { supabase } from "@/integrations/supabase/client";
import type { QueueBatch, QueueUpdate } from "./chapter-publisher";
import { queueLock, readQueue, type QueueKey } from "./chapter-journal";
import workerUrl from "./chapter-publisher.worker.ts?worker&url";

export { discardBatch } from "./chapter-journal";

export async function resumeQueue(
  owner: string,
  scope: string,
  waiting: (snapshot: QueueBatch[]) => void,
) {
  const key: QueueKey = [owner, scope];
  if (!navigator.locks || !globalThis.indexedDB) return [];
  let live = true;
  async function progress() {
    const snapshot = await readQueue(key, true).catch(() => []);
    if (live) {
      waiting(snapshot);
      timer = setTimeout(progress, 4000);
    }
  }
  let timer = setTimeout(progress, 500);
  try {
    return await navigator.locks.request(queueLock(key), () => readQueue(key));
  } finally {
    live = false;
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

const active = new Set<string>();
const marker = (owner: string, scope: string) => "eternal:upload:" + owner + ":" + scope;

// Reopen interrupted uploads even when the app starts on the home page.
export async function wakeUploads() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return;
  const owner = session.user.id;
  const prefix = marker(owner, "");
  for (const name of Object.keys(localStorage)) {
    if (!name.startsWith(prefix) || active.has(name)) continue;
    const scope = name.slice(prefix.length);
    void handOff(
      owner,
      scope,
      [],
      () => {},
      () => {},
      { current: null },
    ).catch(() => {});
  }
}

export async function handOff(
  owner: string,
  scope: string,
  jobs: QueueBatch[],
  update: (e: QueueUpdate) => void,
  notice: (text: string) => void,
  append: { current: ((job: QueueBatch) => void) | null },
) {
  const name = marker(owner, scope);
  if (active.has(name)) throw new Error("Já existe um envio nesta fila.");
  active.add(name);
  try {
    for (let attempt = 0; ; attempt++) {
      if (!navigator.onLine && !jobs.length) {
        notice("Sem conexão. A fila continua quando a internet voltar.");
        await new Promise<void>((resolve) =>
          window.addEventListener("online", () => resolve(), { once: true }),
        );
      }
      const result = await transfer(owner, scope, jobs, update, notice, append);
      if (result !== "interrupted") {
        if (result) {
          try {
            localStorage.removeItem(name);
          } catch {
            /* private browsing */
          }
        }
        return result;
      }
      if (attempt >= 3 && navigator.onLine)
        throw new Error("Conexão instável. As páginas confirmadas foram salvas. Tente novamente.");
      notice("Reconectando a fila a partir da última página confirmada…");
      await new Promise((resolve) => setTimeout(resolve, 1500 * 2 ** Math.min(attempt, 3)));
      jobs = [];
    }
  } finally {
    active.delete(name);
  }
}

async function transfer(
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
  let timer: ReturnType<typeof setTimeout>;
  let ready = false;
  let pingTimer: ReturnType<typeof setTimeout>;
  function ping() {
    if (!document.hidden && ready) {
      clearTimeout(timer);
      clearTimeout(pingTimer);
      port1.postMessage({ type: "ping" });
      pingTimer = setTimeout(() => reconnect(), 10000);
    }
  }
  let reconnect: () => void;
  return new Promise<boolean | "interrupted">((resolve, reject) => {
    reconnect = () => resolve("interrupted");
    function watch() {
      clearTimeout(pingTimer);
      clearTimeout(timer);
      timer = setTimeout(
        () => {
          if (ready) resolve("interrupted");
          else
            reject(
              new Error(
                "O navegador não confirmou a gravação da fila. Confira o armazenamento e tente novamente.",
              ),
            );
        },
        ready ? 45000 : 120000,
      );
    }
    port1.onmessage = ({ data }) => {
      watch();
      if (data.type === "ready") {
        ready = true;
        try {
          localStorage.setItem(marker(owner, scope), "1");
        } catch {
          /* IDB still works */
        }
        if (data.id) outstanding.delete(data.id);
        if (!outstanding.size)
          notice(
            "Fila salva neste aparelho. Aguarde a confirmação do servidor antes de desligar. Se o envio parar, reabra o app com a mesma conta.",
          );
      }
      if (data.type === "deferred")
        notice("A pasta adicional ainda não foi salva. Mantenha a tela aberta.");
      if (data.type === "update") update(data.update);
      if (data.type === "interrupted") resolve("interrupted");
      if (["done", "fallback", "error"].includes(data.type)) {
        clearTimeout(timer);
        port1.close();
        if (data.type === "error") reject(new Error(data.message));
        else resolve(data.type === "done");
      }
    };
    document.addEventListener("visibilitychange", ping);
    window.addEventListener("pageshow", ping);
    worker.postMessage({ key, jobs, token: session.access_token }, [port2]);
    append.current = (job) => {
      outstanding.add(job.id);
      port1.postMessage({ type: "append", job });
    };
    watch();
  }).finally(() => {
    clearTimeout(timer);
    clearTimeout(pingTimer);
    document.removeEventListener("visibilitychange", ping);
    window.removeEventListener("pageshow", ping);
    append.current = null;
    subscription.unsubscribe();
    port1.close();
  });
}
