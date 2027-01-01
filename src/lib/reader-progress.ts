/** Pure reader position helpers. The database retains a percentage; this device
 * additionally remembers the page and fractional offset, without storing images. */
export type ReadingCheckpoint = {
  pageId: string;
  pageNumber?: number;
  offset: number;
  progress: number;
  savedAt: number;
};
// Compare only within the current chapter, never across accounts or rereads.
export function samePosition(a: ReadingCheckpoint | null, b: ReadingCheckpoint) {
  return a?.pageId === b.pageId && a.progress === b.progress && a.offset === b.offset;
}

export type CloudCheckpoint = { page_anchor?:string|null; page_offset?:number|null; chapter_id: string; progress: number; read_at: string };
export type ReaderPosition = { index: number; offset: number };

export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, Number.isFinite(value) ? value : min));
}

export function positionFromPercent(percent: number, count: number): ReaderPosition {
  if (count < 1) return { index: 0, offset: 0 };
  const position = clamp(percent, 0, 99.999) / 100 * count;
  const index = Math.min(count - 1, Math.floor(position));
  return { index, offset: position - index };
}

export function percentFromPosition(position: ReaderPosition, count: number) {
  return count ? Math.min(99, Math.floor(100 * (position.index + clamp(position.offset, 0, 1)) / count)) : 0;
}

export function chooseResume(
  pageIds: string[], local: ReadingCheckpoint | null, cloud: CloudCheckpoint | null,
): ReaderPosition {
  const cloudTime = cloud ? Date.parse(cloud.read_at) : -Infinity;
  const localIndex = local ? pageIds.indexOf(local.pageId) : -1;
  if (local && localIndex >= 0 && (!cloud || local.savedAt >= cloudTime)) {
    return local.progress >= 100 ? { index: 0, offset: 0 } : { index: localIndex, offset: clamp(local.offset, 0, 1) };
  }
  if(cloud && cloud.progress<100 && cloud.page_anchor && typeof cloud.page_offset==="number"){
    const index=pageIds.indexOf(cloud.page_anchor);
    if(index>=0)return {index,offset:clamp(cloud.page_offset,0,1)};
  }
  return cloud && cloud.progress < 100 ? positionFromPercent(cloud.progress, pageIds.length) : { index: 0, offset: 0 };
}

/** Find the page intersecting the top of the readable viewport in O(log n). */
export function locatePage(count: number, bottomAt: (index: number) => number, viewportTop: number) {
  let low = 0, high = Math.max(0, count - 1);
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (bottomAt(mid) <= viewportTop) low = mid + 1;
    else high = mid;
  }
  return low;
}

export function atChapterEnd(lastLoaded: boolean, lastBottom: number, viewportBottom: number) {
  return lastLoaded && Number.isFinite(lastBottom) && lastBottom <= viewportBottom + 12;
}

export function checkpointKey(userId: string, chapterId: string) {
  return "eternal-reader-v2:" + userId + ":" + chapterId;
}

export function readLocalCheckpoint(userId: string, chapterId: string): ReadingCheckpoint | null {
  try {
    const raw = JSON.parse(window.localStorage.getItem(checkpointKey(userId, chapterId)) ?? "null") as ReadingCheckpoint | null;
    if (!raw || typeof raw.pageId !== "string" || !Number.isFinite(raw.savedAt) ||
        !Number.isFinite(raw.offset) || !Number.isFinite(raw.progress)) return null;
    return { ...raw, offset: clamp(raw.offset, 0, 1), progress: clamp(raw.progress, 0, 100) };
  } catch { return null; }
}

export function writeLocalCheckpoint(userId: string, chapterId: string, checkpoint: ReadingCheckpoint): boolean {
  try {
    window.localStorage.setItem(checkpointKey(userId, chapterId), JSON.stringify(checkpoint));
    return true;
  } catch { return false; }
}

// Local anchors are still saved immediately. Exit, chapter end and reconnect bypass this budget.
export function checkpointDue(now: number, lastWrite: number, savedAt: number, local: boolean) {
  return !lastWrite || now - lastWrite >= (local ? 8000 : 3000) ||
    (now - savedAt >= 2000 && now - lastWrite >= 3000);
}

// Only replay against a known older position in this chapter. A missing row could
// mean the reader has already moved to another chapter on a second device.
export function pendingAnchor(point: ReadingCheckpoint | null, remote: CloudCheckpoint | null,
  chapter: string, pages: string[], now: number) {
  if (!point || !remote || remote.chapter_id !== chapter || !pages.includes(point.pageId) ||
      point.savedAt > now || !(point.savedAt > Date.parse(remote.read_at))) return null;
  return point;
}
