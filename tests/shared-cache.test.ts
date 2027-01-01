import { afterEach, beforeEach, expect, test } from "bun:test";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/integrations/supabase/types";
import { MAX_JSON, decode, encode } from "../src/lib/cache/codec.server";
import { policy, scopes, requestSchema, actionSchema } from "../src/lib/cache/policy";
import { Transport } from "../src/lib/cache/redis.server";
import { SharedReads } from "../src/lib/cache/reads.server";
import { manage, serve } from "../src/lib/cache/service.server";
import { loadPublished } from "../src/lib/cache/source.server";

// Official SDK, with only the HTTP boundary replaced. No network or real credentials.
const env = {
  UPSTASH_REDIS_REST_URL: "https://fixture.upstash.io",
  UPSTASH_REDIS_REST_TOKEN: "test-only",
  UPSTASH_CACHE_TIMEOUT_MS: "55",
};
const original = globalThis.fetch;
const entries = new Map<string, { value: string; until: number }>();
const calls: string[][] = [];
const tags = Object.fromEntries(scopes.map((s) => [s, crypto.randomUUID()]));
const versions = async () => ({ ...tags });
let time: number, mode: string, loads: number;
const now = () => time;
const loader = async () => [{ id: ++loads }];
const cache = (id = "stage", settings: Record<string, string> = env) =>
  new SharedReads(new Transport("eternal:v1:" + id, settings, now), now);
const req = { kind: "latest", limit: 8 } as const;
const run = (c: SharedReads) => c.read(req, versions, loader);
beforeEach(() => {
  time = Date.parse("2026-12-31T12:00:00Z");
  entries.clear();
  calls.length = 0;
  loads = 0;
  mode = "ok";
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    if (!String(url).startsWith(env.UPSTASH_REDIS_REST_URL))
      throw new Error("unexpected destination");
    const args = JSON.parse(String(init.body)).map(String);
    const [command, key, value] = args;
    calls.push(args);
    if (mode === "timeout")
      return new Promise((_resolve, reject) =>
        init.signal!.addEventListener("abort", () => reject(new Error("timeout"))),
      );
    if (mode === "offline") throw new Error("offline");
    if (mode === "401" || mode === "429")
      return Response.json(
        { error: mode === "401" ? "Unauthorized" : "quota exceeded" },
        { status: Number(mode) },
      );
    if ((entries.get(key)?.until ?? Infinity) <= time) entries.delete(key);
    const found = entries.get(key);
    let result: unknown;
    switch (command.toLowerCase()) {
      case "ping":
        result = "PONG";
        break;
      case "get":
        result = found?.value ?? null;
        break;
      case "incrby":
        result = Number(found?.value ?? 0) + Number(value);
        entries.set(key, { value: String(result), until: found?.until ?? Infinity });
        break;
      case "expire":
        if (found) found.until = time + Number(value) * 1000;
        result = 1;
        break;
      case "set": {
        const flags = args.map((a: string) => a.toUpperCase());
        if (flags.includes("NX") && found) {
          result = null;
          break;
        }
        entries.set(key, { value, until: time + Number(args[flags.indexOf("EX") + 1]) * 1000 });
        result = "OK";
        break;
      }
      default:
        throw new Error("unexpected command");
    }
    return Response.json({ result });
  }) as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = original;
});

test("cache-aside across instances, local hit, jitter, expiry and separation", async () => {
  const a = cache();
  expect(await run(a)).toBe('[{"id":1}]');
  expect(a.status().misses).toBe(1);
  expect(a.status().byKind).toEqual([
    { kind: "latest", hits: 0, misses: 1, local: 0, joined: 0, loads: 1, bypass: 0, errors: 0 },
  ]);
  const count = calls.length;
  expect(await run(a)).toBe('[{"id":1}]');
  expect(calls).toHaveLength(count);
  const b = cache();
  expect(await run(b)).toBe('[{"id":1}]');
  expect(b.status().hits).toBe(1);
  expect(a.status().byKind[0]?.local).toBe(1);
  expect(b.status().byKind[0]?.hits).toBe(1);
  expect(await run(cache("another"))).toBe('[{"id":2}]');
  const ttl = ([...entries].find(([k]) => k.endsWith(":latest:8"))![1].until - time) / 1000;
  expect(ttl).toBeGreaterThanOrEqual(27);
  expect(ttl).toBeLessThanOrEqual(30);
  time += 31000;
  expect(await run(a)).toBe('[{"id":3}]');
  expect(policy({ kind: "daily" }, Date.parse("2027-01-01T02:59:59Z")).variant).not.toBe(
    policy({ kind: "daily" }, Date.parse("2027-01-01T03:00:00Z")).variant,
  );
});
test("version change, selective expiry and late in-flight writer", async () => {
  const a = cache();
  let finish!: (data: unknown[]) => void;
  const pending = a.read(
    req,
    versions,
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  await Bun.sleep(10);
  tags.latest = crypto.randomUUID();
  a.forget("latest");
  expect(await run(a)).toBe('[{"id":1}]');
  finish([{ id: 0 }]);
  await pending;
  expect(await run(cache())).toBe('[{"id":1}]');
  tags.latest = crypto.randomUUID();
  time += 10001;
  expect(await run(a)).toBe('[{"id":2}]');
});
test("missing, disabled, unsafe URL, missing migration: bypass before Redis", async () => {
  for (const settings of [
    {},
    { ...env, UPSTASH_CACHE_ENABLED: "false" },
    { ...env, UPSTASH_REDIS_REST_URL: "http://invalid" },
  ]) {
    expect(await run(cache("x", settings))).toBeNull();
  }
  expect(await cache().read(req, async () => null, loader)).toBeNull();
  expect(calls.length + loads).toBe(0);
});
test("REST errors, failed auth, quota and timeout fall back without retry", async () => {
  for (mode of ["401", "429", "timeout", "offline"]) {
    const a = cache();
    const n = calls.length;
    await run(a);
    expect(calls.length - n).toBe(1);
    expect(a.status().fallbacks).toBe(1);
    expect(a.status().loads).toBe(1);
    expect(a.status().state).toBe(
      mode === "401" ? "invalid" : mode === "429" ? "quota" : "offline",
    );
    expect(JSON.stringify(a.status())).not.toContain(env.UPSTASH_REDIS_REST_TOKEN);
  }
});
test("circuit breaker and half-open recovery", async () => {
  mode = "offline";
  const a = cache();
  for (let i = 0; i < 4; i++) {
    await run(a);
    time += 13000;
  }
  expect(calls).toHaveLength(3);
  mode = "ok";
  time += 31000;
  await run(a);
  expect(a.status().state).toBe("online");
});
test("monthly budget across instances and month reset", async () => {
  const config = { ...env, UPSTASH_CACHE_MAX_COMMANDS: "32" };
  const a = cache("prod", config),
    b = cache("prod", config);
  await run(a);
  await run(b);
  expect(b.status().state).toBe("budget");
  const n = calls.length;
  time += 32000;
  await run(b);
  expect(calls).toHaveLength(n);
  time = Date.parse("2027-01-01T01:00:00Z");
  await run(b);
  expect(b.status().state).toBe("online");
});
test("bounded data, signed links, failed reads and cold titles never stored remotely", async () => {
  const a = cache();
  const payload = JSON.stringify([{ body: "ação".repeat(10000) }]);
  const value = await encode(payload, time + 5000);
  expect((await decode(value!, time, 10))?.json).toBe(payload);
  expect(await encode("x".repeat(MAX_JSON + 1), time)).toBeNull();
  expect(await encode('[{"url":"https://x/a?token=abc"}]', time)).toBeNull();
  for (let i = 0; i < 120; i++) await a.read({ kind: "work", slug: "work-" + i }, versions, loader);
  expect(a.status().entries).toBeLessThanOrEqual(96);
  expect(calls.length).toBe(0);
  await expect(
    a.read(req, versions, async () => {
      throw new Error("db");
    }),
  ).rejects.toThrow("db");
  expect([...entries.keys()].some((k) => k.endsWith("latest:8"))).toBe(false);
});
test("progressive cold waves on the same key", async () => {
  for (const n of [1, 10, 50, 100, 500, 1000]) {
    const a = cache(String(n));
    const results = await Promise.all(Array.from({ length: n }, () => run(a)));
    expect(new Set(results).size).toBe(1);
    const s = a.status();
    expect([s.loads, s.checks, s.joined, s.commands]).toEqual([1, 1, n - 1, 5]);
  }
});
test("multiple workers deduplicate origin misses by lease", async () => {
  const workers = Array.from({ length: 6 }, () => cache());
  const results = await Promise.all(workers.map(run));
  const samples = workers.map((worker) => worker.status().byKind[0]!);
  expect(samples.reduce((n, row) => n + row.hits + row.misses, 0)).toBe(
    calls.filter(([op]) => op?.toLowerCase() === "get").length,
  );
  expect(new Set(results).size).toBe(1);
  expect(loads).toBe(1);
});
test("deny arbitrary read shapes and admin operations, even with a warm cache", async () => {
  for (const kind of [
    "inventory",
    "profile",
    "coins",
    "history",
    "home_overview",
    "achievements",
    "secret",
  ])
    expect(requestSchema.safeParse({ kind }).success).toBe(false);
  expect(requestSchema.safeParse({ ...req, userId: "victim" }).success).toBe(false);
  expect(actionSchema.safeParse({ action: "expire", scope: "*" }).success).toBe(false);
  const a = cache();
  await run(a);
  const n = calls.length;
  const db = {
    rpc: async (name: string) => {
      expect(name).toBe("has_role");
      return { data: false, error: null };
    },
  } as never;
  for (const action of ["expire", "ping", "status"] as const)
    await expect(manage(a, db, "reader", { action, scope: "rank" })).rejects.toThrow(
      "Acesso restrito",
    );
  expect(calls).toHaveLength(n);
});
test("public projections even for an admin, two reader sessions, no personal reads", async () => {
  const seen: string[] = [];
  const db = (user: string) =>
    createClient<Database>("https://local.test", "fixture", {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        headers: { Authorization: "Bearer " + user },
        fetch: async (url, init) => {
          const path = decodeURIComponent(String(url));
          seen.push(path);
          expect(new Headers(init?.headers).get("authorization")).toBe("Bearer " + user);
          if (path.includes("shared_read_versions")) return Response.json(tags);
          if (path.includes("/rpc/has_role")) return Response.json(user === "admin");
          if (path.includes("/rpc/home_public_v5"))
            return Response.json({ works: {}, trending: [], progress: user, friends: [user] });
          return Response.json([{ id: "public" }]);
        },
      },
    });
  const a = cache(),
    admin = db("admin"),
    reader = db("reader");
  expect((await serve(a, admin, req)).json).toBe('[{"id":"public"}]');
  expect((await serve(a, reader, req)).json).toBe('[{"id":"public"}]');
  expect(seen.length).toBe(2);
  expect(seen[1]).toContain("status=eq.published");
  expect(seen[1]).toContain("manga.published=eq.true");
  for (const session of [admin, reader]) {
    expect((await serve(a, session, { kind: "home" })).json).toBe('[{"works":{},"trending":[]}]');
  }
  expect(seen.filter((path) => path.includes("/rpc/home_public_v5"))).toHaveLength(1);
  await loadPublished(admin, { kind: "catalog", sort: "updated" });
  expect(seen.at(-1)).toContain("published=eq.true");
  await loadPublished(admin, { kind: "scans" });
  expect(seen.at(-1)).not.toContain("owner_id");
  expect((await manage(a, admin, "admin", { action: "ping" })).message).toContain("respondeu");
});

test("failed Postgres reads are not cached, replayed or serialized as SDK errors", async () => {
  let attempts = 0;
  const db = createClient<Database>("https://local.test", "fixture", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (url) => {
        if (String(url).includes("shared_read_versions")) return Response.json(tags);
        attempts++;
        return Response.json({ code: "57014", message: "private details" }, { status: 400 });
      },
    },
  });
  const a = cache();
  const result = await serve(a, db, req);
  expect(result).toEqual({ json: null, failed: true, code: "57014" });
  expect(attempts).toBe(1);
  expect(a.status().entries).toBe(0);
});
test("missing revisions never serve a stale local result", async () => {
  const a = cache();
  await run(a);
  time += 10001;
  expect(
    await a.read(
      req,
      async () => {
        throw new Error("unavailable");
      },
      loader,
    ),
  ).toBeNull();
  expect(a.status().localHits).toBe(0);
});
