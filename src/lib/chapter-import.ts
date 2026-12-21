import { checkChapterPages } from "./chapter-images";

type ExistingChapters = ReadonlyMap<number, { id: string; status: string }>;

const naturalOrder = new Intl.Collator("pt-BR", { numeric: true, sensitivity: "base" });

/** Chapter numbers are stored as numeric(8, 2). Reject input the DB would silently round. */
export function parseChapterNumber(text: string): number | null {
  const value = text.trim().replace(",", ".");
  if (!/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(value)) return null;
  const number = Number(value);
  return number <= 100000 ? number : null;
}

function folderNumber(label: string) {
  const match =
    label.match(/(?:cap(?:í|i)?tulo|chapter|chap|ch|cap)\s*[-_.#:]?\s*(\d+(?:[.,]\d+)?)/i) ??
    label.match(/^\s*(\d+(?:[.,]\d+)?)(?:$|[\s._-])/);
  return match?.[1]?.replace(",", ".");
}

function isMetadata(file: File) {
  return (
    /(?:^|\/)__MACOSX\//i.test(file.webkitRelativePath) ||
    /^(?:\._|\.DS_Store$|Thumbs\.db$|desktop\.ini$)/i.test(file.name) ||
    /\.(?:txt|nfo|json|xml|ini|db|md|url|html?)$/i.test(file.name)
  );
}

export type ImportReport = {
  skipped: string[];
  issues: string[];
  metadata: number;
};

export function numberConflict(existing: ExistingChapters, number: number, draftId?: string) {
  const match = existing.get(number);
  if (!match || (draftId === match.id && match.status === "draft")) return null;
  return match.status === "draft" ? "rascunho existente" : "já cadastrado na obra";
}

export async function prepareChapterFolder(
  selection: File[],
  existing: ExistingChapters,
  queued: ReadonlySet<number>,
  onProgress?: (done: number, total: number) => void,
) {
  const report: ImportReport = { skipped: [], issues: [], metadata: 0 };
  const folders = new Map<string, File[]>();
  for (const file of selection) {
    if (isMetadata(file)) {
      report.metadata++;
      continue;
    }
    const parts = (file.webkitRelativePath || "").split("/");
    const label = (parts.length >= 3 ? parts[1] : parts[0]) || "Capítulo";
    const files = folders.get(label) ?? [];
    files.push(file);
    folders.set(label, files);
  }

  const entries = Array.from(folders, ([label, files]) => ({
    label,
    files,
    number: folderNumber(label),
  })).sort((a, b) => naturalOrder.compare(a.label, b.label));
  const reserved = new Set([...existing.keys(), ...queued]);
  let next = 1;
  for (const number of reserved) next = Math.max(next, Math.floor(number) + 1);
  for (const entry of entries) {
    if (entry.number !== undefined) reserved.add(Number(entry.number));
  }

  const candidates = [];
  const inFolder = new Set<number>();
  for (const entry of entries) {
    let number = entry.number;
    if (number === undefined) {
      while (reserved.has(next)) next++;
      number = String(next++);
    }
    const parsed = parseChapterNumber(number);
    if (parsed !== null) {
      const conflict =
        numberConflict(existing, parsed) ?? (queued.has(parsed) ? "já na fila" : null);
      if (conflict) {
        report.skipped.push(`${entry.label} · ${conflict}`);
        continue;
      }
      if (inFolder.has(parsed)) {
        report.skipped.push(`${entry.label} · número ${parsed} repetido na pasta`);
        continue;
      }
      inFolder.add(parsed);
      number = String(parsed);
    }
    candidates.push({ ...entry, number });
  }

  const files = candidates.flatMap((entry) => entry.files);
  const errors = await checkChapterPages(files, (done) => onProgress?.(done, files.length));
  const chapters = [];
  const signatures = new Map<string, typeof candidates>();
  for (const entry of candidates) {
    const failed = entry.files.filter((file) => errors.has(file));
    if (failed.length) {
      // Never silently publish a chapter with holes in the page sequence.
      const examples = failed.slice(0, 3).map((file) => `${file.name} — ${errors.get(file)}`);
      const count = failed.length === 1 ? "1 arquivo" : `${failed.length} arquivos`;
      report.issues.push(`${entry.label} · ${count} · ${examples.join(" ")}`);
      continue;
    }
    entry.files.sort((a, b) =>
      naturalOrder.compare(a.webkitRelativePath || a.name, b.webkitRelativePath || b.name),
    );
    const checks = pageSequence(entry.files);
    const signature = entry.files.map((f) => f.size).join(",");
    const matches = signatures.get(signature) ?? [];
    for (const other of matches) {
      if (await samePages(entry.files, other.files)) {
        checks.push("Conteúdo idêntico a " + other.label);
        break;
      }
    }
    matches.push(entry);
    signatures.set(signature, matches);
    chapters.push({
      checks,
      ...entry,
      title: /extra|especial|ep[ií]logo/i.test(entry.label) ? entry.label.slice(0, 150) : "",
      urls: entry.files.map(() => null),
    });
  }
  return { chapters, report };
}

/** Advisory only: covers, inserts and extras need not be sequential. */
export function pageSequence(files: File[]) {
  const sequence = files
    .map((f) => f.name.match(/(\d+)\D*\.[^.]+$/)?.[1])
    .map(Number)
    .filter(Number.isSafeInteger);
  const notes: string[] = [];
  const seen = new Set<number>();
  for (const [i, n] of sequence.entries()) {
    const prev = sequence[i - 1];
    if (seen.has(n)) notes.push("Página " + n + " repetida");
    else if (prev !== undefined && n < prev) notes.push("Página " + n + " fora de ordem");
    else if (prev !== undefined && n > prev + 1) notes.push("Salto de " + prev + " para " + n);
    seen.add(n);
    if (notes.length >= 4) break;
  }
  return notes;
}

// Compare only folders with identical page counts and sizes, in bounded chunks.
async function samePages(a: File[], b: File[]) {
  for (const [i, file] of a.entries()) {
    for (let pos = 0; pos < file.size; pos += 262144) {
      const x = new Uint8Array(await file.slice(pos, pos + 262144).arrayBuffer());
      const y = new Uint8Array(await b[i]!.slice(pos, pos + 262144).arrayBuffer());
      if (x.length !== y.length || x.some((v, j) => v !== y[j])) return false;
    }
  }
  return true;
}
