import {assignment,usePublicationDesk} from "@/lib/publication-desk";
import {ReserveLabel} from "./PublicationDesk";
import { ScheduledChapters } from "./ScheduledChapters";
import { useCatalogTime } from "@/lib/cosmetics";
import { BatchTiming, ChapterTiming } from "./ChapterTiming";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, CircleAlert, FolderUp, LoaderCircle, Play, Plus, RotateCcw, Trash2 } from "lucide-react";

import { Badge } from "@/components/common/EBadge";
import { Button } from "@/components/common/EButton";
import { field } from "@/components/admin/WorkForm";
import { supabase } from "@/integrations/supabase/client";
import { CHAPTER_FORMATS, CHAPTER_SIZE_HINT } from "@/lib/chapter-images";
import { ChapterImportReport } from "./ChapterImportReport";
import { useChapterQueue, type QueueMode } from "./useChapterQueue";

export function AdminChapterQueue() {
  const [selectedWorkId, setSelectedWorkId] = useState("");
  const [mode, setMode] = useState<QueueMode>("published");
  const [timed, setTimed] = useState(false);
  const [start, setStart] = useState("");
  const [step, setStep] = useState("60");
  const now = useCatalogTime();
  const {
    batches, running, preparing, notice, error, emptyReport, folderInput,
    chooseFolder, addFolder, updateChapter, schedule, processQueue, retryBatch, removeBatch,
  } = useChapterQueue();

  const works = useQuery({
    queryKey: ["admin-chapter-queue-works"],
    queryFn: async () => {
      const { data, error: queryError } = await supabase
        .from("manga")
        .select("id, title, scan_id, published")
        .is("deleted_at", null)
        .order("title", { ascending: true });
      if (queryError) throw queryError;
      return data ?? [];
    },
  });

  const {desk}=usePublicationDesk();
  const access=assignment(desk,selectedWorkId);
  const work = works.data?.find((entry) => entry.id === selectedWorkId && access.allowed);
  const queuedBatches = batches.filter((batch) => batch.status === "queued").length;
  const activeBatches = batches.filter((batch) => batch.status === "processing");
  const totalChapters = batches.reduce((sum, batch) => sum + batch.chapters.length, 0);
  const completedChapters = batches.reduce((sum, batch) =>
    sum + batch.chapters.filter((chapter) => chapter.status === "published" || chapter.status === "draft").length, 0);
  const totalPages = batches.reduce((sum, batch) => sum + batch.chapters.reduce((pageSum, chapter) => pageSum + chapter.urls.length, 0), 0);

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-border bg-card/50 p-4 sm:p-5">
        <h2 className="text-lg font-semibold">Fila de publicação multiobra</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Até duas obras são enviadas ao mesmo tempo. Adicione outras pastas durante o envio. A fila pula capítulos já cadastrados e rascunhos pelo número.
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {CHAPTER_FORMATS} · {CHAPTER_SIZE_HINT}. Aguarde a confirmação do servidor antes de desligar.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
          <label className="space-y-1 text-sm">
            <span className="block">Obra que vai receber os capítulos</span>
            <select className={`${field} w-full`} value={selectedWorkId} onChange={(e) => { setSelectedWorkId(e.target.value); setStart(""); }} disabled={!!preparing}>
              <option value="">Selecione uma obra…</option>
              {(works.data ?? []).map(entry=>{
                const a=assignment(desk,entry.id);
                return <option key={entry.id} disabled={!a.allowed} value={entry.id}>{entry.title}{desk?" · "+a.label:""}</option>
              })}
            </select>
            {desk&&selectedWorkId&&<ReserveLabel desk={desk} id={selectedWorkId}/>}
          </label>
          <label className="space-y-1 text-sm">
            <span className="block">Ao terminar o envio</span>
            <select className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm" value={timed ? "scheduled" : mode} onChange={(e) => {
              setTimed(e.target.value === "scheduled");
              setMode(e.target.value === "draft" ? "draft" : "published");
            }} disabled={!!preparing}>
              <option value="published">Publicar capítulos</option>
              <option value="scheduled">Agendar no servidor</option>
              <option value="draft">Salvar como rascunhos</option>
            </select>
          </label>
        </div>

        {timed && (
          <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            <label className="min-w-0">Primeira publicação (hora local)
              <input className={field} type="datetime-local" value={start} disabled={!!preparing} onChange={e => setStart(e.target.value)} />
            </label>
            <label>Intervalo em minutos (0 libera todos juntos)
              <input className={field} type="number" min={0} max={43200} value={step} disabled={!!preparing} onChange={e => setStep(e.target.value)} />
            </label>
            {start && Date.parse(start) <= now && <p role="alert">Escolha um horário futuro.</p>}
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input
            ref={folderInput}
            type="file"
            multiple
            className="sr-only"
            onChange={(e) => void addFolder(e, work, mode, false, timed ? { start: Date.parse(start), interval: step ? Number(step) : NaN } : undefined)}
            aria-label="Selecionar pasta com capítulos para a obra escolhida"
          />
          <Button type="button" disabled={!work || !!preparing || works.isLoading || (timed && (!start || !step || Date.parse(start) <= now))} onClick={chooseFolder}>
            <FolderUp className="mr-2 h-4 w-4" />
            {preparing || "Adicionar capítulos à fila"}
          </Button>
          {works.isLoading && <span className="text-xs text-muted-foreground">Carregando obras…</span>}
          {works.isError && <span role="alert" className="text-xs text-destructive">Não foi possível carregar as obras. Atualize a tela.</span>}
        </div>
      </div>

      {notice && <p role="status" className="rounded-xl border border-border bg-muted/30 p-3 text-sm">{notice}</p>}
      {!running && !preparing && totalChapters > 0 && completedChapters === totalChapters && (
        <p role="status" className="rounded-xl border border-emerald-500/40 p-3 text-sm">Envio confirmado pelo servidor. Você já pode desligar o computador. Rascunhos continuam privados.</p>
      )}
      <ScheduledChapters works={works.data ?? []} />
      {emptyReport && <ChapterImportReport report={emptyReport} empty />}
      {error && <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-xl border border-border p-3"><p className="text-xs text-muted-foreground">Lotes na fila</p><p className="mt-1 text-xl font-bold">{batches.length}</p></div>
        <div className="rounded-xl border border-border p-3"><p className="text-xs text-muted-foreground">Capítulos concluídos</p><p className="mt-1 text-xl font-bold">{completedChapters}/{totalChapters}</p></div>
        <div className="rounded-xl border border-border p-3"><p className="text-xs text-muted-foreground">Páginas selecionadas</p><p className="mt-1 text-xl font-bold">{totalPages}</p></div>
        <div className="rounded-xl border border-border p-3"><p className="text-xs text-muted-foreground">Aguardando</p><p className="mt-1 text-xl font-bold">{queuedBatches}</p></div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold">Lotes adicionados</h3>
          {activeBatches.map(batch => <p key={batch.id} className="mt-1 break-words text-sm text-primary">Enviando {batch.workTitle} · {batch.folderName}</p>)}
        </div>
        <Button type="button" disabled={running || !!preparing || !queuedBatches} onClick={() => void processQueue()}>
          {running ? <><LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> Processando fila…</> : <><Play className="mr-2 h-4 w-4" /> {completedChapters ? "Continuar fila" : "Iniciar fila"}</>}
        </Button>
      </div>

      {batches.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-8 text-center">
          <Plus className="mx-auto h-7 w-7 text-muted-foreground" />
          <p className="mt-2 font-medium">Sua fila está vazia</p>
          <p className="mt-1 text-sm text-muted-foreground">Escolha uma obra e adicione uma pasta com os capítulos. Depois, adicione outras obras sem esperar os envios terminarem.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {batches.map((batch) => {
            const completed = batch.chapters.filter((chapter) => chapter.status === "published" || chapter.status === "draft").length;
            const batchPages = batch.chapters.reduce((sum, chapter) => sum + chapter.urls.length, 0);
            const uploadedPages = batch.chapters.reduce((sum, chapter) => sum + chapter.uploaded, 0);
            const tone = batch.status === "completed" ? "success" : batch.status === "partial" ? "muted" : batch.status === "processing" ? "primary" : "muted";
            const label = batch.status === "completed" ? "Concluído" : batch.status === "partial" ? "Atenção necessária" : batch.status === "processing" ? "Enviando" : "Na fila";
            return (
              <article key={batch.id} className="rounded-2xl border border-border bg-card/40 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-semibold">{batch.workTitle}</p>
                    {desk&&<ReserveLabel desk={desk} id={batch.workId}/>}
                    <p className="mt-0.5 break-words text-xs text-muted-foreground">
                      {batch.folderName} · {batch.chapters.length} capítulo(s) · {batchPages}{" "}
                      página(s) ·{" "}
                      {batch.mode === "published"
                        ? batch.chapters.some((c) => c.scheduledAt)
                          ? "Publicação programada"
                          : "Publicar direto"
                        : "Salvar como rascunho"}
                    </p>
                  </div>
                  <Badge tone={tone}>{label}</Badge>
                </div>

                <div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuemin={0} aria-valuemax={batchPages} aria-valuenow={uploadedPages} aria-label={`Páginas enviadas de ${batch.workTitle}`}>
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${batchPages ? Math.round(uploadedPages / batchPages * 100) : 0}%` }} />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{uploadedPages}/{batchPages} páginas enviadas · {completed}/{batch.chapters.length} capítulos concluídos</p>

                {batch.mode === "published" && completed < batch.chapters.length && (
                  <BatchTiming
                    disabled={running}
                    apply={(start, step) => schedule(start, step, batch.id)}
                  />
                )}
                <ChapterImportReport report={batch.report} />
                {batch.error && <p role="alert" className="mt-3 flex items-start gap-2 text-sm text-destructive"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />{batch.error}</p>}

                <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
                  {batch.chapters.map((chapter) => (
                    <div key={chapter.id} className="rounded-xl border border-border/70 p-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="break-words text-sm font-medium">{chapter.label}</p>
                          <p className="text-xs text-muted-foreground">{chapter.urls.length} página(s) · {chapter.uploaded} enviadas</p>
                        </div>
                        <span className={`text-xs ${chapter.status === "error" ? "text-destructive" : chapter.status === "published" || chapter.status === "draft" ? "text-emerald-500" : "text-muted-foreground"}`}>
                          {chapter.status === "queued" ? "Aguardando" : chapter.status === "uploading" ? chapter.progress || "Enviando" : chapter.status === "saving" ? "Salvando" : chapter.status === "published" ? (chapter.scheduledAt && Date.parse(chapter.scheduledAt)>now?"Agendado":"Publicado") : chapter.status === "draft" ? "Rascunho" : "Falhou"}
                        </span>
                      </div>
                      <div className="mt-2 grid gap-2 sm:grid-cols-[minmax(0,1fr)_120px]">
                        <label className="space-y-1 text-xs text-muted-foreground">
                          <span>Título (opcional)</span>
                          <input className={field} value={chapter.title} maxLength={150} disabled={running || batch.status === "completed" || chapter.status === "published" || chapter.status === "draft"} onChange={(e) => updateChapter(batch.id, chapter.id, { title: e.target.value })} placeholder="Ex.: Extra ou Epílogo" />
                        </label>
                        <ChapterTiming
                          now={now}
                          chapter={chapter}
                          disabled={
                            running ||
                            batch.status === "completed" ||
                            chapter.status === "published" ||
                            chapter.status === "draft"
                          }
                          onChange={(scheduledAt) =>
                            updateChapter(batch.id, chapter.id, { scheduledAt })
                          }
                        />
                        <label className="space-y-1 text-xs text-muted-foreground">
                          <span>Número</span>
                          <input className={field} value={chapter.number} disabled={running || batch.status === "completed" || chapter.status === "published" || chapter.status === "draft"} inputMode="decimal" onChange={(e) => updateChapter(batch.id, chapter.id, { number: e.target.value })} />
                        </label>
                      </div>
                      {chapter.error && <p className="mt-2 break-words text-xs text-destructive">{chapter.error}</p>}
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex flex-wrap justify-end gap-2">
                  {batch.status === "partial" && <Button type="button" size="sm" variant="secondary" disabled={running} onClick={() => retryBatch(batch.id)}><RotateCcw className="mr-2 h-3.5 w-3.5" />Tentar novamente</Button>}
                  {batch.status !== "processing" && <Button type="button" size="sm" variant="ghost" disabled={running} onClick={() => removeBatch(batch.id)}><Trash2 className="mr-2 h-3.5 w-3.5" />Remover da fila</Button>}
                  {batch.status === "completed" && <span className="flex items-center gap-1 text-xs text-emerald-500"><CheckCircle2 className="h-4 w-4" />Tudo concluído</span>}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p className="text-xs text-muted-foreground">Selecione a pasta de um capítulo ou uma pasta com subpastas como Capítulo 01 e Capítulo 02. As páginas seguem a ordem 1, 2, 10. Pastas sem número recebem o próximo capítulo disponível.</p>
    </section>
  );
}
