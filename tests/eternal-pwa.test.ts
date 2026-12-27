import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8"));
const worker = readFileSync("public/eternal-sw.js", "utf8");
const offline = readFileSync("public/pwa/offline.html", "utf8");

test("manifest has standalone start, valid icons, safe scope and no native-store dependency", () => {
  expect(manifest.display).toBe("standalone");
  expect(manifest.start_url).toBe("/inicio");
  expect(manifest.scope).toBe("/");
  expect(manifest.id).toBe("/");
  expect(manifest.prefer_related_applications).toBe(false);
  for (const icon of [...manifest.icons, { src: "/pwa/apple-touch-icon.png", sizes: "180x180" }]) {
    const png = readFileSync("public" + icon.src);
    const size = Number(icon.sizes.split("x")[0]);
    expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(png.readUInt32BE(16)).toBe(size);
    expect(png.readUInt32BE(20)).toBe(size);
  }
  expect(manifest.icons.some((icon: { purpose: string }) => icon.purpose === "maskable")).toBe(true);
});

type WorkerEvent = { waitUntil(value: Promise<void>): void } | {
  request: { url: string; mode: string; method: string };
  respondWith(value: Promise<Response>): void;
};

function harness() {
  const listeners = new Map<string, (event: WorkerEvent) => void>();
  const writes: string[] = [];
  const deleted: string[] = [];
  const fetched: Array<{ url: string; init?: RequestInit }> = [];
  let fail = false;
  let claim = false;
  const onlineResponse = new Response("online", { status: 200 });
  const cache = {
    put: async (key: string, response: Response) => { expect(await response.text()).toContain('id="eternal-offline"'); writes.push(key); },
    match: async (key: string) => key === "/pwa/offline.html" ? new Response(offline) : undefined,
  };
  runInNewContext(worker, {
    self: { location: { origin: "https://eternal.example" }, addEventListener: (name: string, fn: (event: WorkerEvent) => void) => listeners.set(name, fn), clients: { claim: async () => { claim = true; } } },
    caches: { open: async () => cache, keys: async () => ["eternal-pwa-public-v0", "eternal-pwa-public-v1", "unrelated-cache"], delete: async (key: string) => { deleted.push(key); return true; } },
    fetch: async (request: Request | URL | { url: string }, init?: RequestInit) => {
      const url = request instanceof URL ? request.href : request.url;
      fetched.push({ url, ...(init ? { init } : {}) });
      if (fail) throw new Error("offline");
      return url.endsWith("/pwa/offline.html") ? new Response(offline, { headers: { "Content-Type": "text/html" } }) : onlineResponse;
    },
    Request, Response, URL, Error,
  });
  function navigate(url: string, mode = "navigate", method = "GET") {
    let response: Promise<Response> | undefined;
    listeners.get("fetch")!({ request: { url, mode, method }, respondWith: (value: Promise<Response>) => { response = value; } });
    return response;
  }
  return { listeners, writes, deleted, fetched, navigate, onlineResponse, setOffline: () => { fail = true; }, claimed: () => claim };
}

test("worker precaches only a verified public fallback and deletes only its own obsolete caches", async () => {
  const h = harness();
  let result: Promise<void> | undefined;
  h.listeners.get("install")!({ waitUntil: (value: Promise<void>) => { result = value; } });
  await result;
  expect(h.writes).toEqual(["/pwa/offline.html"]);
  expect(h.fetched[0]?.init).toEqual({ method: "GET", cache: "reload", credentials: "omit", redirect: "error" });
  h.listeners.get("activate")!({ waitUntil: (value: Promise<void>) => { result = value; } });
  await result;
  expect(h.deleted).toEqual(["eternal-pwa-public-v0"]);
  expect(h.claimed()).toBe(true);
});

test("all API, protected media, mutations and cross-origin requests bypass worker caching", async () => {
  const h = harness();
  expect(h.navigate("https://eternal.example/api/public/media/sign", "navigate")).toBeUndefined();
  expect(h.navigate("https://eternal.example/api/public/media/file", "cors")).toBeUndefined();
  expect(h.navigate("https://eternal.example/assets/app.js", "no-cors")).toBeUndefined();
  expect(h.navigate("https://eternal.example/__l5e/assets-v1/a", "navigate")).toBeUndefined();
  expect(h.navigate("https://eternal.example/inicio", "navigate", "POST")).toBeUndefined();
  expect(h.navigate("https://backend.example/auth/v1/user", "navigate")).toBeUndefined();
  expect(await h.navigate("https://eternal.example/inicio")).toBe(h.onlineResponse);
  expect(h.fetched.at(-1)?.init?.cache).toBe("no-cache");
  expect(h.writes).toEqual([]);
  h.setOffline();
  const response = await h.navigate("https://eternal.example/ler/obra/1");
  expect(await response?.text()).toContain('id="eternal-offline"');
  expect(h.writes).toEqual([]);
});

test("root and account menu wire native prompt with fallback instructions and no forced install", () => {
  const root = readFileSync("src/routes/__root.tsx", "utf8");
  const provider = readFileSync("src/components/PwaProvider.tsx", "utf8");
  const page = readFileSync("src/routes/_authenticated/instalar.tsx", "utf8");
  expect(root).toContain('href: "/manifest.webmanifest"');
  expect(root).toContain("<PwaProvider>");
  expect(provider).toContain("beforeinstallprompt");
  expect(provider).toContain("appinstalled");
  expect(provider).toContain("await event.prompt()");
  expect(provider).toContain("import.meta.env.PROD && !frame");
  expect(page).toContain("Adicionar à Tela de Início");
  expect(page).toContain("onClick={() => void pwa.requestInstall()}");
  expect(worker).not.toContain("skipWaiting(");
});
