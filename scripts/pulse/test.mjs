import webPush from "web-push";
import assert from "node:assert/strict";
const { publicKey, privateKey } = webPush.generateVAPIDKeys();
Object.assign(process.env, {
  PULSE_SUPABASE_URL: "https://test.invalid",
  PULSE_CONTACT: "mailto:test@example.org",
  PULSE_SERVICE_KEY: "test",
  PULSE_VAPID_PUBLIC: publicKey,
  PULSE_VAPID_PRIVATE: privateKey,
});
const calls = [];
globalThis.fetch = async (url, options) => {
  assert.equal(url.href, "https://test.invalid/rest/v1/rpc/pulse_delivery");
  const { op, args } = JSON.parse(options.body);
  calls.push(op);
  if (op === "lease")
    return Response.json(
      ["ok", "expired", "retry", "blocked"].map((id) => ({
        id,
        endpoint:
          id === "blocked" ? "https://example.org/" : "https://fcm.googleapis.com/fcm/send/" + id,
        keys: {},
        category: "social",
      })),
    );
  if (op === "ack") {
    assert.deepEqual(args.sent, ["ok"]);
    assert.deepEqual(args.gone.sort(), ["blocked", "expired"]);
  }
  return Response.json(true);
};
webPush.sendNotification = async ({ endpoint }, body) => {
  assert.equal(new URL(endpoint).hostname, "fcm.googleapis.com");
  assert.deepEqual(JSON.parse(body), { category: "social" });
  if (!endpoint.endsWith("/ok"))
    throw Object.assign(new Error(), { statusCode: endpoint.endsWith("/expired") ? 410 : 503 });
};
await import("./deliver.mjs");
assert.deepEqual(calls, ["sync", "lease", "ack"]);
