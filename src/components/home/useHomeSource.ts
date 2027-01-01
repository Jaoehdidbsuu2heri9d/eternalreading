import { useState, useEffect } from "react";
import { signMediaUrls } from "@/lib/api";

// Batch only a single render pass. The signer owns the session-scoped cache.
let queue: { url: string; receive: (signed: string | null) => void }[] = [];
function enqueue(url: string, receive: (signed: string | null) => void) {
  queue.push({ url, receive });
  if (queue.length === 1)
    queueMicrotask(async () => {
      const batch = queue;
      queue = [];
      try {
        const result = await signMediaUrls(batch.map((item) => item.url));
        batch.forEach((item, index) => item.receive(result[index] ?? null));
      } catch {
        batch.forEach((item) => item.receive(null));
      }
    });
}

export function useHomeSource(url?: string | null, enabled = true) {
  const [link, set] = useState<{ url: string; signed: string }>();
  const protectedUrl = url?.startsWith("/api/public/media/");
  useEffect(() => {
    if (!enabled || !url || !protectedUrl) return;
    let live = true;
    const request = () =>
      enqueue(url, (signed) => {
        if (live && signed) set({ url, signed });
      });
    request();
    window.addEventListener("online", request);
    return () => {
      live = false;
      window.removeEventListener("online", request);
    };
  }, [enabled, url, protectedUrl]);
  if (!protectedUrl) return url;
  return link && link.url === url ? link.signed : null;
}
