import { expect, test } from "bun:test";
import { snapshot, recoverRead, pollDelay } from "../src/lib/optimized-reads";
import { samePosition } from "../src/lib/reader-progress";

test("limita leituras, libera vaga após falha e descarta consulta cancelada na fila", async () => {
  let peak = 0, active = 0;
  const controller = new AbortController();
  const requests = Array.from({ length: 6 }, (_, i) => snapshot(async () => {
    peak = Math.max(peak, ++active);
    await new Promise(resolve => setTimeout(resolve, 5));
    active--;
    if (!i) throw new Error("offline");
    return i;
  }, i === 2 ? controller.signal : undefined));
  controller.abort();
  const results = await Promise.allSettled(requests);
  expect(peak).toBe(2);
  expect(results.map(r => r.status)).toEqual(["rejected", "fulfilled", "rejected", "fulfilled", "fulfilled", "fulfilled"]);
});

test("recupera falha temporária uma vez e respeita permissões", () => {
  expect(recoverRead.retry(0, { code: "PGRST003" })).toBe(true);
  expect(recoverRead.retry(1, { status: 503 })).toBe(false);
  expect(recoverRead.retry(0, { code: "42501" })).toBe(false);
  expect(pollDelay(60000, 1)).toBe(120000);
  expect(pollDelay(60000, 0)).toBe(60000);
});

test("somente a posição já confirmada pode ser suprimida", () => {
  const p = { pageId: "a", progress: 50, offset: 0.5, savedAt: 1 };
  expect(samePosition(null, p)).toBe(false);
  expect(samePosition(p, { ...p, savedAt: 2 })).toBe(true);
  expect(samePosition(p, { ...p, pageId: "b" })).toBe(false);
  expect(samePosition(p, { ...p, offset: 0.4 })).toBe(false);
  expect(samePosition(p, { ...p, progress: 100 })).toBe(false);
});
