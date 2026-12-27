import type { QueueBatch } from "./chapter-publisher";

type Add = (job: QueueBatch, ready?: Promise<QueueBatch | null>) => void;

// Reserve the work's place before asynchronous local staging finishes.
export function runChapterLanes(
  jobs: QueueBatch[],
  publish: (job: QueueBatch) => Promise<void>,
  connect: (add: Add) => void,
) {
  return new Promise<void>((resolve, reject) => {
    const pending = jobs.map((job) => ({
      workId: job.workId,
      ready: Promise.resolve<QueueBatch | null>(job),
    }));
    const active = new Set<string>();
    let failure: unknown;
    function pump() {
      while (active.size < 2) {
        const index = pending.findIndex((item) => !active.has(item.workId));
        if (index < 0) break;
        const { workId, ready } = pending.splice(index, 1)[0]!;
        active.add(workId);
        void ready
          .then((job) => (job ? publish(job) : undefined))
          .catch((error) => {
            failure ??= error;
          })
          .finally(() => {
            active.delete(workId);
            pump();
          });
      }
      if (!active.size) {
        if (failure) reject(failure);
        else resolve();
      }
    }
    connect((job, ready = Promise.resolve(job)) => {
      pending.push({ workId: job.workId, ready });
      pump();
    });
    pump();
  });
}
