import { expect, test } from "bun:test";
import { QueryClient } from "@tanstack/react-query";
import { readingRefresh } from "../src/lib/reading-refresh";

test("uma conclusão atualiza uma vez cada prefixo afetado e respeita leitor e obra", async () => {
  const client = new QueryClient();
  const keys = [
    ["catalog", "home-v5", "a"],
    ["profile", "a", "stats"],
    ["work-frame", "a", "story"],
    ["profile", "b"],
    ["work-frame", "a", "other"],
    ["work-frame", "b", "story"],
    ["profile-stats", "a"],
  ];
  for (const key of keys) client.setQueryData(key, 123);
  const batch = readingRefresh(client);
  batch.invalidateQueries({ queryKey: ["catalog"] });
  batch.invalidateQueries({ queryKey: ["profile", "a"] });
  batch.invalidateQueries({ queryKey: ["profile", "a"] });
  batch.invalidateQueries({ queryKey: ["work-frame", "a", "story"] });
  const events: string[] = [];
  const stop = client.getQueryCache().subscribe((event) => {
    if (event.type === "updated" && event.action.type === "invalidate")
      events.push(event.query.queryHash);
  });
  expect(events).toHaveLength(0);
  await batch.flush();
  expect(events).toHaveLength(3);
  expect(keys.map((key) => client.getQueryState(key)?.isInvalidated)).toEqual([
    true,
    true,
    true,
    false,
    false,
    false,
    false,
  ]);
  expect(keys.map((key) => client.getQueryData(key))).toEqual(keys.map(() => 123));
  stop();
  client.clear();
});
