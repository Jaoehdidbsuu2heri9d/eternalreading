// Only for the Vite UI harness. Never import from the app.

export async function manageSharedReads({ data }: { data: { action: string; scope?: string } }) {
  return {
    byKind: [
      { kind: "home", hits: 4, misses: 1, local: 3, joined: 2, loads: 1, bypass: 0, errors: 0 },
    ],
    started: 1,
    sampled: 2,
    blockedUntil: 0,
    state: "online",
    versionsReady: true,
    hits: 80,
    misses: 20,
    localHits: 3,
    joined: 7,
    avoided: 90,
    failures: 0,
    fallbacks: 0,
    commands: 110,
    reserved: 330000,
    limit: 400000,
    checks: 1,
    loads: 20,
    rejected: 0,
    month: "2026-12",
    message: data.action === "ping" ? "PONG" : data.scope,
  };
}
