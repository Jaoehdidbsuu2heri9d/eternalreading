import { useEffect, useState } from "react";

export function AppUpdate({ version }: { version: string }) {
  const [available, setAvailable] = useState("");
  const [deferred, setDeferred] = useState("");

  useEffect(() => {
    let last = 0;
    let pending: AbortController | undefined;
    async function check(force = false) {
      if (document.hidden || !navigator.onLine || pending || (!force && Date.now() - last < 60_000))
        return;
      last = Date.now();
      const controller = new AbortController();
      pending = controller;
      const timeout = window.setTimeout(() => controller.abort(), 10_000);
      try {
        const response = await fetch("/eternal-version.json", {
          cache: "no-store",
          credentials: "omit",
          signal: controller.signal,
        });
        if (!response.ok) return;
        const next = (await response.json())?.version;
        if (typeof next === "string" && /^[a-z0-9]+$/.test(next) && !controller.signal.aborted) {
          setAvailable(next === version ? "" : next);
        }
      } catch {
        // Offline, timeout or a deployment in progress. Retry on the next wake.
      } finally {
        clearTimeout(timeout);
        pending = undefined;
      }
    }
    const wake = () => void check();
    const retry = () => void check(true);
    wake();
    const timer = window.setInterval(wake, 10 * 60_000);
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("pageshow", wake);
    window.addEventListener("online", retry);
    window.addEventListener("vite:preloadError", retry);
    return () => {
      pending?.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("pageshow", wake);
      window.removeEventListener("online", retry);
      window.removeEventListener("vite:preloadError", retry);
    };
  }, [version]);

  if (!available || available === deferred) return null;
  return (
    <aside
      role="status"
      className="fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[100] mx-auto max-w-sm rounded-2xl border bg-background p-4 text-sm text-foreground shadow-xl"
    >
      <strong>Nova versão da Eternal disponível</strong>
      <p className="my-2">
        Atualizar recarrega a página. Termine o que estiver fazendo antes de continuar.
      </p>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          className="rounded-xl px-4 py-3"
          onClick={() => setDeferred(available)}
        >
          Depois
        </button>
        <button
          type="button"
          className="rounded-xl bg-primary px-4 py-3 font-bold text-primary-foreground"
          onClick={() => window.location.reload()}
        >
          Atualizar
        </button>
      </div>
    </aside>
  );
}
