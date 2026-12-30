import { useEffect, useState } from "react";

const cycle = 30 * 86400000;

// Wake only at a cycle boundary, even if the RPG or ranking stays open.
export function useReign(until?: string | null) {
  const [now, setNow] = useState(Date.now);
  const end = Date.parse(until ?? "");
  const remaining = end - now;
  const sealed = remaining > cycle;
  useEffect(() => {
    if (!(remaining > 0)) return;
    const boundary = sealed ? end - cycle : end;
    const timer = window.setTimeout(
      () => setNow(Date.now()),
      Math.min(2_147_483_647, Math.max(1, boundary - Date.now())),
    );
    return () => window.clearTimeout(timer);
  }, [end, remaining, sealed]);
  return { active: remaining > 0, sealed, end };
}
