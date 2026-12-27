import { useEffect, useState } from "react";

const reminderKey = "eternal-update-reminder";
const day = 24 * 60 * 60_000;
let inMemory = "";

function postpone(version: string) {
  inMemory = version + ":" + (Date.now() + day);
  try {
    localStorage.setItem(reminderKey, inMemory);
  } catch {
    // Private browsing can disable persistent storage.
  }
}

function postponed(version: string) {
  let reminder = inMemory;
  try {
    reminder = localStorage.getItem(reminderKey) ?? reminder;
  } catch {
    // Keep the choice in this tab.
  }
  const [target, until] = reminder.split(":");
  return target === version && Number(until) > Date.now();
}

export function AppUpdate({ version }: { version: string }) {
  const [available, setAvailable] = useState("");
  function dismiss(reload: boolean) {
    postpone(available);
    setAvailable("");
    if (reload) {
      // Request a fresh document even when an intermediary cached the old HTML.
      const { pathname, search, hash } = window.location;
      window.location.replace(
        window.location.origin +
          pathname +
          search +
          (search ? "&" : "?") +
          "__eternal_update=" +
          available +
          hash,
      );
    }
  }

  useEffect(() => {
    const { pathname, search, hash } = window.location;
    const marker = /[?&]__eternal_update=([a-z0-9]+)$/.exec(search);
    if (marker) {
      if (marker[1] !== version && marker[1]) postpone(marker[1]);
      history.replaceState(
        history.state,
        "",
        window.location.origin + pathname + search.slice(0, marker.index) + hash,
      );
    }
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
        const response = await fetch("/eternal-version.json?t=" + last, {
          cache: "no-store",
          credentials: "omit",
          signal: controller.signal,
        });
        if (!response.ok) return;
        const next = (await response.json())?.version;
        if (typeof next === "string" && /^[a-z0-9]+$/.test(next) && !controller.signal.aborted) {
          // Vite stamps both files with a base-36 build timestamp.
          const newer = Number.parseInt(next, 36) > Number.parseInt(version, 36);
          setAvailable(newer && !postponed(next) ? next : "");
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

  if (!available) return null;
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
        <button type="button" className="rounded-xl px-4 py-3" onClick={() => dismiss(false)}>
          Depois
        </button>
        <button
          type="button"
          className="rounded-xl bg-primary px-4 py-3 font-bold text-primary-foreground"
          onClick={() => dismiss(true)}
        >
          Atualizar
        </button>
      </div>
    </aside>
  );
}
