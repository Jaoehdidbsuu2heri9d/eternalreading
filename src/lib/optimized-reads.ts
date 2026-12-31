// Limit heavy snapshots per tab. The reader, authentication and writes never queue here.
let running = 0;
const waiting: Array<() => void> = [];

export async function snapshot<T>(load: (request: AbortSignal) => Promise<T>, signal?: AbortSignal): Promise<T> {
  if (running >= 2) await new Promise<void>((resolve) => waiting.push(resolve));
  else running++;
  const request = new AbortController();
  const cancel = () => request.abort();
  const timer = setTimeout(cancel, 20000);
  try {
    if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
    signal?.addEventListener("abort", cancel, { once: true });
    const result = await load(request.signal);
    if (request.signal.aborted) throw new Error("Request timed out");
    return result;
  } catch (error) {
    if (request.signal.aborted && !signal?.aborted) throw new Error("Request timed out");
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
    const next = waiting.shift();
    if (next) next();
    else running--;
  }
}

// One staggered recovery attempt for transient reads only. Never retry permissions or validation.
export const recoverRead = {
  retry: (count: number, error: unknown) => {
    const e = error as { code?: string; message?: string; status?: number } | null;
    return count === 0 && (
      /^(08\w{3}|53\w{3}|57P0[123]|57014|PGRST00[0-3])$/.test(e?.code ?? "") ||
      [408, 429, 502, 503, 504].includes(e?.status ?? 0) ||
      /failed to fetch|fetch failed|networkerror|load failed|timed? ?out|bad gateway|service unavailable/i.test(e?.message ?? "")
    );
  },
  retryDelay: () => 1800 + Math.floor(Math.random() * 2200),
};

export function pollDelay(interval: number, failures: number) {
  return interval * 2 ** Math.min(failures, 2);
}
