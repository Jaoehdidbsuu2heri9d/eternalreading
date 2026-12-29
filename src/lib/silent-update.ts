// Only refresh on landing screens. Readers, forms, checkout, admin and new
// routes are excluded by default, even if the manifest arrives mid-navigation.
const landings = new Set([
  "/",
  "/inicio",
  "/explorar",
  "/favoritos",
  "/historico",
  "/ranking",
  "/atualizacoes",
  "/instalar",
]);
const applied = "eternal:applied-build";

export function watchUpdates(build: number, busy: () => boolean) {
  let timer: number | undefined;
  let pending: AbortController | undefined;
  let checkedAt = 0;

  function safe() {
    return (
      landings.has(location.pathname) &&
      !document.hidden &&
      navigator.onLine &&
      !busy() &&
      !document.querySelector(
        '[data-reader-page], dialog[open], [role="dialog"], [role="alertdialog"], [role="menu"]',
      ) &&
      !document.activeElement?.matches("input,textarea,select,[contenteditable]") &&
      !Object.keys(localStorage).some((key) => key.startsWith("eternal:upload:"))
    );
  }

  function cancel() {
    window.clearTimeout(timer);
    pending?.abort();
    pending = undefined;
  }

  async function check(address: string) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 6000);
    pending = controller;
    try {
      if (location.href !== address || !safe()) return;
      const response = await fetch("/eternal-version.json", {
        cache: "no-store",
        credentials: "omit",
        redirect: "error",
        signal: controller.signal,
      });
      if (!response.ok) return;
      const next = (await response.json())?.version;
      if (
        !Number.isSafeInteger(next) ||
        controller.signal.aborted ||
        location.href !== address ||
        !safe()
      )
        return;
      checkedAt = Date.now();
      // The CDN can briefly serve an old document alongside a new manifest.
      // Never reload twice for the same release or downgrade a running client.
      if (next <= build || next <= Number(sessionStorage.getItem(applied))) return;
      sessionStorage.setItem(applied, String(next));
      location.reload();
    } catch {
      // Offline, interrupted request, unavailable storage or incomplete deploy.
      // Keep the current document and retry on a later safe return.
    } finally {
      window.clearTimeout(timeout);
      if (pending === controller) pending = undefined;
    }
  }

  function schedule(delay: number) {
    cancel();
    if (!landings.has(location.pathname) || document.hidden || !navigator.onLine) return;
    const address = location.href;
    timer = window.setTimeout(() => void check(address), delay);
  }

  const wake = () => schedule(250);
  const restored = (event: PageTransitionEvent) => {
    if (event.persisted) wake();
  };
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  document.addEventListener("visibilitychange", wake, options);
  window.addEventListener("pageshow", restored, options);
  window.addEventListener("online", wake, options);
  for (const event of ["pagehide", "offline", "pointerdown", "keydown", "wheel", "input"]) {
    window.addEventListener(event, cancel, { ...options, capture: true, passive: true });
  }
  // A landing page can stay open for hours in the installed app.
  const idleCheck = window.setInterval(() => {
    if (!pending && Date.now() - checkedAt >= 300000) schedule(5000);
  }, 300000);
  schedule(750);

  return {
    cancel,
    navigated() {
      // Let the previous page flush its progress before considering a refresh.
      if (Date.now() - checkedAt >= 60000) schedule(1800);
    },
    dispose() {
      window.clearInterval(idleCheck);
      listeners.abort();
      cancel();
    },
  };
}
