// Run in isolation with bun tests/catalog-upload.integration.ts.
import assert from "node:assert/strict";
import { mock } from "bun:test";
import { staticDimensions, uploadGroups, GROUP_BYTES } from "../src/lib/catalog-images";
const folder = "chapters/10000000-0000-4000-8000-000000000001";
const page = (i: number) => new File([new Uint8Array([255, 216, 255, i])], i + ".jpg");
const files = Array.from({ length: 9 }, (_, i) => page(i));
const png = new Uint8Array(72);
png.set([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 3, 232, 0, 0, 7, 208]);
png.set([73, 68, 65, 84], 37);
assert.deepEqual(staticDimensions(png, png.length), [1000, 2000]);
png.set([97, 99, 84, 76], 37);
png.set([73, 68, 65, 84], 49);
assert.equal(staticDimensions(png, png.length), undefined);
assert.deepEqual(
  uploadGroups([page(0), new File([new Uint8Array(GROUP_BYTES)], "big.jpg"), page(1)], true),
  [[0], [1], [2]],
);
assert.equal(
  uploadGroups(
    Array.from({ length: 2654 }, () => files[0]!),
    true,
  ).length,
  664,
);
let checks = 0;
const stats: number[] = [];
let allowed = true;
let reserved = false;
const stored = new Map<string, number>();
mock.module("@/integrations/supabase/client", () => ({
  supabase: {
    rpc: async (_name: string, input: { p_files: number }) => {
      stats.push(input.p_files);
      return { error: null };
    },
    auth: { getSession: async () => ({ data: { session: { access_token: "test" } } }) },
  },
}));
mock.module("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    auth: {
      getUser: async () => {
        checks++;
        return { data: { user: { id: "test" } } };
      },
    },
    rpc: async (op:string) => ({ data: allowed && !(reserved && op==="editorial_upload") }),
  },
}));
mock.module("@/lib/api", () => ({ signMediaUrls: async () => [] }));
mock.module("@/lib/cloudflare-r2.server", () => ({
  getR2Config: () => ({}),
  putR2Object: async (key: string, body: ArrayBuffer, type: string) => {
    assert.equal(type, "image/jpeg");
    const n = new Uint8Array(body)[3]!;
    if (n === 2) throw new Error("simulated");
    if (n === 0) await Bun.sleep(12);
    stored.set("/api/public/media/" + key, n);
  },
}));
const { Route } = await import("../src/routes/api/public/media/$");
const { uploadImagesInParallel } = await import("../src/lib/catalog-admin");
const post = Route.options.server!.handlers!.POST;
let omitLength = false;
globalThis.fetch = async (path, init) => {
  const req = new Request("https://test.local" + path, init);
  const body = await req.arrayBuffer();
  if (!omitLength) req.headers.set("content-length", String(body.byteLength));
  return post({
    params: { _splat: String(path).split("?")[0]!.split("/").at(-1) },
    request: new Request(req.url, { method: "POST", headers: req.headers, body }),
  });
};
const results = await uploadImagesInParallel(folder, files);
assert.equal(checks, 3);
assert.deepEqual(stats, [8]);
assert.equal(stored.size, 8);
assert.deepEqual(
  results.map((r) => (r.url ? stored.get(r.url) : null)),
  [0, 1, null, 3, 4, 5, 6, 7, 8],
);
allowed = false;
const denied = await uploadImagesInParallel(folder, files.slice(0, 4));
assert.ok(denied.every((r) => !r.url && r.error));
assert.equal(stored.size, 8);
allowed = true;
reserved = true;
for (const count of [1, 4]) {
  const blocked = await uploadImagesInParallel(folder, files.slice(0, count));
  assert.ok(blocked.every((r) => !r.url && r.error));
  assert.equal(stored.size, 8);
}
reserved = false;
omitLength = true;
const fallback = await uploadImagesInParallel(folder, [page(10), page(11)]);
assert.deepEqual(
  fallback.map((r) => stored.get(r.url!)),
  [10, 11],
);
assert.equal(stored.size, 10);
omitLength = false;
const large = new File([page(12), new Uint8Array(11 * 1024 * 1024)], "12.jpg");
const before = checks;
const mixed = await uploadImagesInParallel(folder, [page(10), page(11), large, page(13), page(14)]);
assert.equal(checks - before, 3);
assert.deepEqual(
  mixed.map((r) => stored.get(r.url!)),
  [10, 11, 12, 13, 14],
);
console.log(
  "OK • 9 pages, 3 authorizations, isolated failure, ordered URLs, denied access, APNG and batch limits",
);

const upload = globalThis.fetch;
let requests = 0;
globalThis.fetch = async (path, init) => {
  assert.ok(init?.signal);
  if (++requests === 1) return new Response(null, { status: 429 });
  return upload(path, init);
};
const resumed = await uploadImagesInParallel(folder, [page(15), page(16)]);
assert.equal(requests, 2);
assert.deepEqual(
  resumed.map((r) => stored.get(r.url!)),
  [15, 16],
);
allowed = false;
await uploadImagesInParallel(folder, [page(17), page(18)]);
assert.equal(requests, 3, "permission errors must not cause a retry");
console.log("OK • request deadline, temporary rate limit and no retry on denied uploads");
