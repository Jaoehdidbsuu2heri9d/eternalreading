// Run in isolation with bun tests/chapter-publisher.integration.ts.
import assert from "node:assert/strict";
import { mock } from "bun:test";
import type { QueueBatch, QueueChapter } from "../src/lib/chapter-publisher";

const attempts: string[][] = [];
const saved: string[] = [];
let interrupted = true;
let snapshot: QueueChapter | undefined;

mock.module("../src/lib/catalog-admin", () => ({
  listChapterNumbers: async () => new Map([[1, { id: "existing", status: "published" }]]),
  uploadImagesInParallel: async (
    _folder: string,
    files: File[],
    _progress: unknown,
    _limit: number,
    background: { checkpoint: (pages: { index: number; url: string }[]) => Promise<void> },
  ) => {
    attempts.push(files.map((file) => file.name));
    const pages = files.map((file, index) => ({ index, url: "/api/public/media/" + file.name }));
    if (interrupted) {
      await background.checkpoint(pages.slice(0, 1));
      throw new Error("interrupted");
    }
    await background.checkpoint(pages);
    return pages;
  },
  saveChapter: async (
    _work: string,
    _id: null,
    chapter: { status: string; published_at: string },
    urls: string[],
  ) => {
    assert.deepEqual(urls, ["/api/public/media/1.jpg", "/api/public/media/2.jpg"]);
    assert.equal(chapter.published_at, "2030-08-05T12:00:00.000Z");
    saved.push(chapter.status);
  },
}));
const { publishBatch } = await import("../src/lib/chapter-publisher");
const chapter: QueueChapter = {
  id: "new",
  scheduledAt: "2030-08-05T12:00:00.000Z",
  label: "2",
  title: "",
  number: "2",
  status: "queued",
  files: [1, 2].map((n) => new File(["data"], n + ".jpg")),
  urls: [null, null],
  uploaded: 0,
  progress: "",
  error: "",
};
const job: QueueBatch = {
  id: "job",
  workTitle: "Work",
  workId: "work",
  scanId: null,
  folderName: "folder",
  mode: "draft",
  status: "queued",
  chapters: [chapter],
  error: "",
  report: { skipped: [], issues: [], metadata: 0 },
};
const worker = {
  client: {} as never,
  token: () => "test",
  save: async (state: QueueChapter) => {
    snapshot = structuredClone(state);
  },
};
await assert.rejects(
  publishBatch(job, () => {}, worker),
  /interrupted/,
);
assert.deepEqual(saved, []);
assert.ok(snapshot);
assert.deepEqual(snapshot.urls, ["/api/public/media/1.jpg", null]);
interrupted = false;
await publishBatch({ ...job, chapters: [snapshot] }, () => {}, worker);
assert.deepEqual(attempts, [["1.jpg", "2.jpg"], ["2.jpg"]]);
assert.deepEqual(saved, ["draft"]);
assert.equal(snapshot.files.length, 0);
await publishBatch({ ...job, chapters: [{ ...chapter, number: "1" }] }, () => {}, worker);
assert.equal(attempts.length, 2);
console.log("OK • interruption, pending pages only, ordered draft and conflict check");
