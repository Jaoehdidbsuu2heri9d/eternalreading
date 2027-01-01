// Share only a timestamp, never the inbox, identity claims, or an access token.
export async function syncInboxOnce(uid: string, sync: () => Promise<boolean>) {
  const key = "eternal:radar-sync:v5:" + uid;
  const run = async () => {
    if (typeof document !== "undefined" && document.hidden) return false;
    try {
      const age = Date.now() - Number(localStorage.getItem(key));
      if (age >= 0 && age < 45000) return true;
    } catch {
      /* Storage can be denied. Query staleTime still applies. */
    }
    const ok = await sync();
    if (ok)
      try {
        localStorage.setItem(key, String(Date.now()));
      } catch {
        /* private browsing */
      }
    return ok;
  };
  if (typeof navigator === "undefined" || !navigator.locks) return run();
  let entered = false;
  try {
    return await navigator.locks.request(key, async () => {
      entered = true;
      return run();
    });
  } catch (error) {
    if (entered) throw error;
    return run();
  }
}
