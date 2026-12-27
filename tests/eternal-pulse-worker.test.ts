import { test, expect } from "bun:test";
import { runInNewContext } from "node:vm";
import { readFileSync } from "node:fs";

test("push hides private messages and always opens Pulse, never an arbitrary link", async () => {
  const listeners = new Map<string, (e: unknown) => void>();
  const opened: string[] = [],
    displayed: string[] = [];
  runInNewContext(readFileSync("public/eternal-sw.js", "utf8"), {
    URL,
    self: {
      location: { origin: "https://eternal.example" },
      addEventListener: (name: string, fn: (e: unknown) => void) => listeners.set(name, fn),
      registration: {
        showNotification: async (title: string, payload: unknown) => {
          displayed.push(JSON.stringify([title, payload]));
        },
      },
      clients: { matchAll: async () => [], openWindow: async (link: string) => opened.push(link) },
    },
  });
  let delivered: Promise<unknown> | undefined;
  const waitUntil = (p: Promise<unknown>) => {
    delivered = p;
  };
  listeners.get("push")!({
    data: { json: () => ({ category: "social", message: "segredo", url: "https://example.org" }) },
    waitUntil,
  });
  await delivered;
  expect(displayed[0]).toContain("amigos");
  expect(displayed[0]).not.toContain("segredo");
  listeners.get("notificationclick")!({ notification: { close: () => {} }, waitUntil });
  await delivered;
  expect(opened).toEqual(["https://eternal.example/pulse"]);
});
