import assert from "node:assert/strict";
import { runChapterLanes } from "../src/lib/chapter-lanes";
import type { QueueBatch } from "../src/lib/chapter-publisher";

const job = (id: string) => ({ id, workId: id[0] }) as QueueBatch;
const started: string[] = [];
let release!: () => void;
const gate = new Promise<void>((resolve) => {
  release = resolve;
});
let releaseB!: () => void;
const gateB = new Promise<void>((resolve) => {
  releaseB = resolve;
});
let add!: Parameters<Parameters<typeof runChapterLanes>[2]>[0];
const done = runChapterLanes(
  [job("A1"), job("A2")],
  async (batch) => {
    started.push(batch.id);
    if (batch.id === "A1") await gate;
    if (batch.id === "B1") {
      await gateB;
      throw new Error("B1");
    }
  },
  (append) => {
    add = append;
  },
);
await new Promise((resolve) => setTimeout(resolve, 0));
assert.deepEqual(started, ["A1"]);
add(job("B1"));
add(job("C1"), Promise.resolve(null));
add(job("C2"));
await new Promise((resolve) => setTimeout(resolve, 0));
assert.deepEqual(started, ["A1", "B1"]);
releaseB();
await new Promise((resolve) => setTimeout(resolve, 0));
assert.deepEqual(started, ["A1", "B1", "C2"]);
release();
await assert.rejects(done, /B1/);
assert.deepEqual(started, ["A1", "B1", "C2", "A2"]);
console.log("OK • concurrent works, append, deferred staging, isolation and FIFO");
