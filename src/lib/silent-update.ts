// Probe every visible route. Only reload browsing screens, never a chapter,
// an editor, checkout, the admin area or an unknown route.
const landings = new Set([
  "/",
  "/inicio",
  "/explorar",
  "/favoritos",
  "/historico",
  "/ranking",
  "/atualizacoes",
  "/instalar",
  "/perfil",
  "/loja",
  "/loja/molduras",
  "/rpg",
]);
const attemptKey = "eternal:live-update:attempt";
const minute = 60_000;
declare const __ETERNAL_BUILD__: number;
export const runningBuild = typeof __ETERNAL_BUILD__ === "number" ? __ETERNAL_BUILD__ : 0;

// Use an already allowed header on the existing notification and reading pulses.
export function tagBuild(request: { setHeader: (name: string, value: string) => unknown }) {
  if (!runningBuild || typeof window === "undefined" || window.top !== window.self) return;
  const app =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone;
  request.setHeader("X-Client-Info", `eternal-${app ? "app" : "web"}/${runningBuild}`);
}

// A reader can unmount while the last checkpoint or reward RPC is still pending.
const holds = new Set<symbol>();
export function holdUpdate() {
  const token = Symbol();
  holds.add(token);
  return () => holds.delete(token);
}

export async function publishedBuild(signal: AbortSignal): Promise<number> {
  const response = await fetch("/eternal-version.json", {
    cache: "no-store",
    credentials: "omit",
    redirect: "error",
    signal,
  });
  if (!response.ok) throw new Error("Versão indisponível");
  const version = (await response.json())?.version;
  if (!Number.isSafeInteger(version) || version <= 0) throw new Error("Versão inválida");
  return version;
}

export function watchUpdates(build: number, busy: () => boolean) {
  const events = new AbortController();
  const options = { signal: events.signal };
  let request: AbortController | undefined;
  let probeTimer: number | undefined;
  let reloadTimer: number | undefined;
  let target = 0;
  let failures = 0;
  let quietUntil = Date.now() + 1800;
  let retryAt = 0;
  let attempts = 0;
  let attemptedBuild = 0;
  let leaving = false;
  const edits = new WeakSet<Element>();

  // A reload is only successful when the new JS actually starts. Ignore the
  // legacy applied-build flag, which older clients wrote before reloading.
  try {
    const previous = JSON.parse(sessionStorage.getItem(attemptKey) ?? "null");
    if (
      previous?.target > build &&
      Number.isSafeInteger(previous.target) &&
      Number.isSafeInteger(previous.count) &&
      Number.isFinite(previous.retryAt)
    ) {
      attemptedBuild = previous.target;
      attempts = Math.max(0, previous.count);
      retryAt = Math.min(previous.retryAt, Date.now() + 15 * minute);
    } else if (previous) {
      sessionStorage.removeItem(attemptKey);
    }
  } catch {
    // Reading continues even when browser storage is unavailable.
  }

  const visible = () => !events.signal.aborted && !leaving && !document.hidden && navigator.onLine;
  function safe() {
    if (holds.size || busy() || document.fullscreenElement) return false;
    if (
      document.querySelector(
        '[data-reader-page], [data-update-block], dialog[open], [role="dialog"], [role="alertdialog"], [role="menu"]',
      ) ||
      document.activeElement?.matches("input,textarea,select,[contenteditable]")
    )
      return false;
    for (const field of document.querySelectorAll("input,textarea,select,[contenteditable]")) {
      if (!edits.has(field)) continue;
      if (field instanceof HTMLInputElement && ["checkbox", "radio"].includes(field.type)) {
        if (field.checked !== field.defaultChecked) return false;
      } else if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
        if (field.value) return false;
      } else if (field instanceof HTMLSelectElement || field.textContent) return false;
    }
    return !Object.keys(localStorage).some((key) => key.startsWith("eternal:upload:"));
  }

  function consider() {
    window.clearTimeout(reloadTimer);
    if (!visible() || target <= build) return;
    const path = location.pathname.replace(/\/$/, "") || "/";
    if (!landings.has(path) && !/^\/(perfil|obra|loja\/colecoes)\/[^/]+$/.test(path)) return;
    const delay = Math.max(quietUntil, retryAt) - Date.now();
    if (delay > 0) {
      reloadTimer = window.setTimeout(consider, delay);
      return;
    }
    try {
      if (!safe()) {
        reloadTimer = window.setTimeout(consider, 2500);
        return;
      }
      const count = Math.min(5, attempts + 1);
      retryAt = Date.now() + Math.min(15, 2 ** (count - 1)) * minute;
      sessionStorage.setItem(attemptKey, JSON.stringify({ target, count, retryAt }));
      attempts = count;
      attemptedBuild = target;
      location.reload();
    } catch {
      // Fail closed if storage is blocked: never create a reload loop.
    }
  }

  function schedule(delay: number) {
    window.clearTimeout(probeTimer);
    if (visible()) probeTimer = window.setTimeout(() => void check(), delay);
  }

  async function check() {
    if (!visible() || request) return;
    const controller = new AbortController();
    request = controller;
    const timeout = window.setTimeout(() => controller.abort(), 6000);
    const started = Date.now();
    try {
      const version = await publishedBuild(controller.signal);
      if (controller.signal.aborted || request !== controller) return;
      failures = 0;
      target = version;
      if (target !== attemptedBuild) {
        retryAt = 0;
        attempts = 0;
      }
    } catch {
      if (request !== controller) return;
      target = 0;
      failures++;
    } finally {
      window.clearTimeout(timeout);
      if (request === controller) {
        request = undefined;
        const interval = failures
          ? Math.min(minute, 10000 * 2 ** Math.min(3, failures - 1))
          : minute;
        schedule(Math.max(0, started + interval - Date.now()));
        consider();
      }
    }
  }

  // Activity postpones only the reload. It must never cancel a version request.
  function cancel() {
    quietUntil = Date.now() + 2500;
  }
  function pause() {
    window.clearTimeout(probeTimer);
    window.clearTimeout(reloadTimer);
    request?.abort();
    request = undefined;
    target = 0;
  }
  function wake() {
    if (!visible()) return pause();
    cancel();
    schedule(0);
  }
  document.addEventListener("visibilitychange", wake, options);
  window.addEventListener(
    "pageshow",
    (event) => {
      leaving = false;
      if (event.persisted) wake();
    },
    options,
  );
  window.addEventListener(
    "pagehide",
    () => {
      leaving = true;
      pause();
    },
    options,
  );
  window.addEventListener("online", wake, options);
  window.addEventListener("offline", pause, options);
  for (const event of [
    "pointerdown",
    "keydown",
    "wheel",
    "scroll",
    "touchmove",
    "input",
    "change",
  ]) {
    window.addEventListener(
      event,
      (e) => {
        cancel();
        if ((e.type === "input" || e.type === "change") && e.target instanceof Element)
          edits.add(e.target);
      },
      { ...options, capture: true, passive: true },
    );
  }
  schedule(0);
  return {
    cancel,
    navigated() {
      cancel();
      consider();
    },
    dispose() {
      events.abort();
      pause();
    },
  };
}
