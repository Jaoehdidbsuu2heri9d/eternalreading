import type { QueueBatch, QueueChapter } from "./chapter-publisher";

// Account + screen + batch + chapter. File blobs stay separate from small progress updates.
export type QueueKey = [string, string];
export const queueLock = (key: QueueKey) => "eternal-chapters:" + JSON.stringify(key);
function openJournal(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("eternal-chapter-uploads", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("queue");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}
function write(db: IDBDatabase, setup: (store: IDBObjectStore) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("queue", "readwrite");
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    try {
      setup(tx.objectStore("queue"));
    } catch (error) {
      tx.abort();
      reject(error);
    }
  });
}
function range(prefix: string[]) {
  return IDBKeyRange.bound(prefix, [...prefix, []]);
}
export async function stage(key: QueueKey, jobs: QueueBatch[]) {
  const db = await openJournal();
  try {
    await write(db, (store) => {
      for (const job of jobs) {
        const prefix = [...key, job.id];
        store.delete(range(prefix));
        store.put(
          { ...job, status: "processing", chapters: job.chapters.map((c) => c.id) },
          prefix,
        );
        for (const chapter of job.chapters) {
          const { files, ...state } = chapter;
          store.put(state, [...prefix, chapter.id]);
          store.put(files, [...prefix, chapter.id, "files"]);
        }
      }
    });
  } finally {
    db.close();
  }
}
export async function checkpoint(key: QueueKey, id: string, chapter: QueueChapter) {
  const db = await openJournal();
  const { files, ...state } = chapter;
  const prefix = [...key, id, chapter.id];
  try {
    await write(db, (store) => {
      store.put(state, prefix);
      if (!files.length) store.delete([...prefix, "files"]);
    });
  } finally {
    db.close();
  }
}
export async function discardBatch(owner: string, scope: string, id: string) {
  if (typeof indexedDB === "undefined") return;
  const db = await openJournal();
  try {
    await write(db, (store) => store.delete(range([owner, scope, id])));
  } finally {
    db.close();
  }
}
// Validation errors must wait for an explicit retry. A killed worker leaves "processing".
export async function pauseBatch(key: QueueKey, job: QueueBatch) {
  const db = await openJournal();
  try {
    await write(db, (store) =>
      store.put({ ...job, status: "partial", chapters: job.chapters.map((c) => c.id) }, [
        ...key,
        job.id,
      ]),
    );
  } finally {
    db.close();
  }
}

export async function readQueue(key: QueueKey, summary = false) {
  const db = await openJournal();
  try {
    const data = await new Promise<Map<string, unknown>>((resolve, reject) => {
      const rows = new Map<string, unknown>();
      const tx = db.transaction("queue");
      const cursor = tx.objectStore("queue").openCursor(range(key));
      cursor.onsuccess = () => {
        const row = cursor.result;
        if (!row) return;
        if (!summary || (row.key as string[]).length < 5)
          rows.set(JSON.stringify(row.key), row.value);
        row.continue();
      };
      tx.oncomplete = () => resolve(rows);
      tx.onabort = () => reject(tx.error);
    });
    const batches: QueueBatch[] = [];
    for (const [path, value] of data) {
      const prefix = JSON.parse(path) as string[];
      if (prefix.length !== 3) continue;
      const job = value as Omit<QueueBatch, "chapters"> & { chapters: string[] };
      const chapters = job.chapters.map((id) => {
        const state = data.get(JSON.stringify([...prefix, id])) as QueueChapter;
        const files =
          (data.get(JSON.stringify([...prefix, id, "files"])) as File[] | undefined) ?? [];
        const saved = state.status === "published" || state.status === "draft";
        return {
          ...state,
          files,
          uploaded: state.urls.filter(Boolean).length,
          status: saved ? state.status : ("queued" as const),
          progress: "",
        };
      });
      batches.push({
        ...job,
        restored: true,
        chapters,
        status: job.status === "processing" ? "processing" : "partial",
        error: job.error || "",
      });
    }
    return batches.sort((a, b) => (a.queuedAt ?? 0) - (b.queuedAt ?? 0));
  } finally {
    db.close();
  }
}
