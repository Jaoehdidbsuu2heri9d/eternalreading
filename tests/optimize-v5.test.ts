import { expect, test } from "bun:test";
import { checkpointDue, pendingAnchor } from "../src/lib/reader-progress";
import { navigationReport, recordNavigation, markBaseline } from "../src/lib/navigation-samples";
import { syncInboxOnce } from "../src/lib/inbox-sync";
import { policy } from "../src/lib/cache/policy";

test("uma posição por segundo por um minuto, incluindo saída e armazenamento bloqueado", () => {
  const count = (local: boolean) => {
    let writes = 0,
      last = 0;
    for (let t = 10000; t < 70000; t += 1000) {
      if (checkpointDue(t, last, t, local)) {
        writes++;
        last = t;
      }
    }
    return writes + Number(last !== 69000);
  };
  expect(count(true)).toEqual(9);
  expect(count(false)).toEqual(21);
  expect(checkpointDue(13000, 10000, 11000, true)).toBe(true);
  expect(checkpointDue(12000, 10000, 11000, true)).toBe(false);
});
test("recupera uma posição local mais recente sem sobrescrever outro capítulo", () => {
  const point = { pageId: "a", offset: 0.1, progress: 20, savedAt: 2000 };
  const remote = { chapter_id: "ch", progress: 10, read_at: new Date(1000).toISOString() };
  expect(pendingAnchor(point, remote, "ch", ["a"], 3000)).toEqual(point);
  expect(pendingAnchor(point, null, "ch", ["a"], 3000)).toBeNull();
  expect(pendingAnchor(point, remote, "other", ["a"], 3000)).toBeNull();
  expect(pendingAnchor(point, remote, "ch", ["b"], 3000)).toBeNull();
  expect(
    pendingAnchor(point, { ...remote, read_at: new Date(3000).toISOString() }, "ch", ["a"], 3000),
  ).toBeNull();
});
test("a Home usa a revisão do catálogo sem colidir com o catálogo", () => {
  const home = policy({ kind: "home" }, 0);
  expect(home.group).toBe("catalog");
  expect(home.ttl).toBe(60);
  expect(home.variant).not.toBe(policy({ kind: "catalog", sort: "updated" }, 0).variant);
});
test("sem dados pessoais na referência e sem misturar sincronização do Radar", async () => {
  const storage = new Map<string, string>();
  const prior = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (k: string, v: string) => storage.set(k, v),
    },
  });
  try {
    recordNavigation("/perfil/private-name", 100);
    recordNavigation("/perfil/member", 300);
    recordNavigation("/not-a-route", 550);
    expect(markBaseline()).toBe(true);
    recordNavigation("/perfil/name", 90);
    expect(navigationReport().rows).toEqual([
      { name: "Perfil", current: 90, count: 1, previous: 200 },
    ]);
    expect([...storage.values()].join("")).not.toContain("private-name");
    let calls = 0;
    const sync = async () => {
      calls++;
      return true;
    };
    await syncInboxOnce("a", sync);
    await syncInboxOnce("a", sync);
    await syncInboxOnce("b", sync);
    expect(calls).toBe(2);
    await syncInboxOnce("c", async () => false);
    await syncInboxOnce("c", sync);
    expect(calls).toBe(3);
  } finally {
    if (prior) Object.defineProperty(globalThis, "localStorage", prior);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});
