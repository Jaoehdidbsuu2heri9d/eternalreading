import { useCatalogTime } from "@/lib/cosmetics";
import { BatchTiming, ChapterTiming } from "./ChapterTiming";
import { useRef, useState } from "react";
import { FolderUp, LoaderCircle, Upload, CheckCircle2 } from "lucide-react";

import { Button } from "@/components/common/EButton";
import { field } from "@/components/admin/WorkForm";
import { CHAPTER_FORMATS, CHAPTER_SIZE_HINT } from "@/lib/chapter-images";
import { ChapterImportReport } from "./ChapterImportReport";
import { useChapterQueue, type QueueMode, type WorkOption } from "./useChapterQueue";

export function BulkChapterPublisher({ work, onDone, onBusyChange }: {
  work: WorkOption;
  onDone: () => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const now = useCatalogTime();
  const {
    batches, running, preparing, notice, error, emptyReport, folderInput,
    chooseFolder, addFolder, updateChapter, schedule, processQueue,
  } = useChapterQueue(work.id);
  const [targetMode, setPendingStatus] = useState<QueueMode | null>(null);
  const pendingStatus = targetMode ?? (batches[0]?.restored ? batches[0].mode : null);
  const replace = useRef(false);
  const selecting = useRef(false);
  const busy = running || !!preparing;
  const groups = batches.flatMap((batch) => batch.chapters);
  const totalPages = groups.reduce((sum, group) => sum + group.urls.length, 0);
  const completedChapters = groups.filter((group) => group.status === "published" || group.status === "draft").length;
  const remaining = groups.length - completedChapters;

  function pickFolder(replaceCurrent: boolean) {
    replace.current = replaceCurrent;
    selecting.current = true;
    chooseFolder();
  }

  async function selectFolder(e: React.ChangeEvent<HTMLInputElement>) {
    await addFolder(e, work, pendingStatus ?? "published", replace.current);
    selecting.current = false;
  }

  async function run(target: QueueMode) {
    if (busy || !remaining || (pendingStatus && pendingStatus !== target)) return;
    setPendingStatus(target);
    onBusyChange(true);
    try {
      const completed = await processQueue(target);
      if (completed && !selecting.current) onDone();
    } finally {
      onBusyChange(false);
    }
  }

  return (
    <div className="min-w-0 space-y-4">
      <input
        ref={folderInput}
        type="file"
        multiple
        className="sr-only"
        onChange={selectFolder}
        aria-label="Selecionar pasta com capítulos"
      />
      <div className="rounded-xl border border-dashed border-border bg-muted/30 p-3 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="hidden rounded-xl bg-primary/10 p-2 text-primary sm:block"><FolderUp className="h-5 w-5" /></div>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm text-muted-foreground">Escolha um capítulo ou uma pasta com subpastas numeradas. A fila pula números já cadastrados, inclusive rascunhos.</p>
            <p className="text-xs text-muted-foreground">
              {CHAPTER_FORMATS} · {CHAPTER_SIZE_HINT}. Aguarde o envio completo antes de desligar. O servidor libera os capítulos agendados automaticamente.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button type="button" size="sm" variant="secondary" disabled={!!preparing} onClick={() => pickFolder(false)}>
                <FolderUp className="h-4 w-4" /> {groups.length ? "Adicionar outra pasta" : "Escolher pasta"}
              </Button>
              {groups.length > 0 && !pendingStatus && (
                <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => pickFolder(true)}>Trocar pasta</Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {notice && <p role="status" className="text-sm text-foreground">{notice}</p>}
      {preparing && <p role="status" className="text-sm">{preparing}</p>}
      {emptyReport && <ChapterImportReport report={emptyReport} empty />}
      <ChapterImportReport report={{
        skipped: batches.flatMap((batch) => batch.report.skipped),
        issues: batches.flatMap((batch) => batch.report.issues),
        metadata: batches.reduce((sum, batch) => sum + batch.report.metadata, 0),
      }} />
      {batches.map((batch) => batch.error && (
        <p key={batch.id} role="alert" className="break-words text-sm text-destructive">{batch.folderName} · {batch.error}</p>
      ))}
      {groups.length > 0 && (
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p className="font-medium">{groups.length} {groups.length === 1 ? "capítulo" : "capítulos"} · {totalPages} {totalPages === 1 ? "página" : "páginas"}</p>
            {completedChapters > 0 && <p className="text-emerald-500">{completedChapters} já salvos</p>}
          </div>
          {remaining > 0 && pendingStatus !== "draft" && (
            <BatchTiming disabled={busy} apply={schedule} />
          )}
          <div className="max-h-[min(32dvh,18rem)] space-y-2 overflow-y-auto pr-1">
            {batches.flatMap((batch) => batch.chapters.map((group) => {
              const saved = group.status === "published" || group.status === "draft";
              return (
              <div key={group.id} className="grid gap-2 rounded-xl border border-border p-3 sm:grid-cols-[minmax(0,1fr)_110px]">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium" title={group.label}>{group.label}</p>
                  <p className="text-xs text-muted-foreground">{group.urls.length} página(s) {group.progress && `· ${group.progress}`}</p>
                  {group.error && <p role="alert" className="break-words text-xs text-destructive">{group.error}</p>}
                  <label className="mt-2 block space-y-1 text-xs text-muted-foreground">
                    <span>Título opcional</span>
                    <input className={field} value={group.title} maxLength={150} disabled={busy || saved} placeholder="Ex.: Extra, Epílogo" onChange={(e) => updateChapter(batch.id, group.id, { title: e.target.value })} />
                  </label>
                  <ChapterTiming now={now} chapter={group} disabled={busy || saved} onChange={scheduledAt=>updateChapter(batch.id,group.id,{scheduledAt})}/>
                </div>
                <label className="space-y-1 text-xs text-muted-foreground">
                  <span>Número do capítulo</span>
                  <input className={field} value={group.number} disabled={busy || saved} inputMode="decimal" onChange={(e) => updateChapter(batch.id, group.id, { number: e.target.value })} />
                  {saved && <span className="flex items-center gap-1 text-emerald-500"><CheckCircle2 className="h-3 w-3" /> Salvo</span>}
                </label>
              </div>
              );
            }))}
          </div>
        </div>
      )}

      {error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      {running && <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="h-4 w-4 animate-spin" />{groups.find((group) => group.progress)?.progress || "Processando capítulos…"}</p>}

      <div className="sticky -bottom-6 flex flex-col-reverse gap-2 border-t border-border bg-background py-3 sm:static sm:flex-row sm:justify-end sm:pb-0">
        <Button type="button" variant="secondary" disabled={busy || !remaining || pendingStatus === "published"} onClick={() => void run("draft")}>
          {pendingStatus === "draft" ? "Continuar rascunhos" : "Salvar como rascunhos"}
        </Button>
        <Button type="button" disabled={busy || !remaining || pendingStatus === "draft"} onClick={() => void run("published")}>
          <Upload className="mr-2 h-4 w-4" />
          {busy ? "Processando…" : pendingStatus === "published" ? "Continuar publicação" : `Enviar e publicar ${remaining} ${remaining === 1 ? "capítulo" : "capítulos"}`}
        </Button>
      </div>
    </div>
  );
}
