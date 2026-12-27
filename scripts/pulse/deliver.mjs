import webPush from "web-push";
const {
  PULSE_SUPABASE_URL: url,
  PULSE_SERVICE_KEY: key,
  PULSE_VAPID_PUBLIC: pub,
  PULSE_VAPID_PRIVATE: priv,
  PULSE_CONTACT: subject,
} = process.env;
if (!url || !key || !pub || !priv || !subject || new URL(url).protocol !== "https:")
  throw new Error("Configure Pulse secrets");
webPush.setVapidDetails(subject, pub, priv);
async function rpc(op, args = {}) {
  const res = await fetch(new URL("/rest/v1/rpc/pulse_delivery", url), {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(25000),
    headers: {
      apikey: key,
      ...(key.startsWith("sb_secret_") ? {} : { Authorization: "Bearer " + key }),
      "content-type": "application/json",
    },
    body: JSON.stringify({ op, args }),
  });
  if (!res.ok) throw new Error("Pulse RPC " + op + " failed with " + res.status);
  return res.json();
}
await rpc("sync");
for (let i = 0; i < 10; i++) {
  const batch = await rpc("lease");
  if (!batch.length) break;
  const sent = [],
    gone = [];
  for (let j = 0; j < batch.length; j += 10) {
    await Promise.all(
      batch.slice(j, j + 10).map(async ({ id, endpoint, keys, category }) => {
        const target = new URL(endpoint);
        if (
          target.protocol !== "https:" ||
          target.port ||
          target.username ||
          target.password ||
          !/^(fcm\.googleapis\.com|([a-z0-9-]+\.)?(push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com))$/.test(
            target.hostname,
          )
        ) {
          gone.push(id);
          return;
        }
        try {
          await webPush.sendNotification({ endpoint, keys }, JSON.stringify({ category }), {
            TTL: 600,
            timeout: 8000,
          });
          sent.push(id);
        } catch (e) {
          if ([404, 410].includes(e.statusCode)) gone.push(id);
        }
      }),
    );
  }
  await rpc("ack", { sent, gone });
  console.log(
    "Pulse",
    sent.length,
    "sent",
    gone.length,
    "retired",
    batch.length - sent.length - gone.length,
    "retry",
  );
  if (batch.length < 100) break;
}
