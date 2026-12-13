import { Link } from "@tanstack/react-router";
import { BookOpen, CalendarDays, ChevronLeft, ChevronRight, LibraryBig, RefreshCw } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { currentReadingMonth, readingMonthLabel, shiftReadingMonth, type PremiumReadingReport } from "@/lib/premium/reading-stats";

export function PremiumReadingStatsView({ report, month, onMonth, loading, error, retry }: {
  report: PremiumReadingReport | undefined; month: string; onMonth: (month: string) => void;
  loading: boolean; error: boolean; retry: () => void;
}) {
  const current = currentReadingMonth();
  const offset = new Date(`${month}-01T12:00:00Z`).getUTCDay();
  const max = Math.max(1, ...(report?.days.map(day => day.chapters) ?? []));
  return <section aria-label="Retrospectiva de leitura" className="space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
      <div className="max-w-xl">
        <h2 className="font-display text-2xl font-bold tracking-tight">Os mundos que você visitou</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Sua jornada, capítulo por capítulo. Cada leitura concluída conta uma vez.</p>
      </div>
      <div className="flex w-full items-center justify-between gap-2 sm:w-auto">
        <Button variant="outline" className="h-11 w-11 shrink-0 p-0" aria-label="Mês anterior" disabled={month <= "2020-01" || loading}
          onClick={() => onMonth(shiftReadingMonth(month, -1))}><ChevronLeft className="h-4 w-4" aria-hidden /></Button>
        <label className="min-w-0 text-sm"><span className="sr-only">Mês da retrospectiva</span>
          <input type="month" min="2020-01" max={current} value={month} onChange={e => { if (e.target.value && e.target.validity.valid) onMonth(e.target.value); }}
            className="min-h-11 w-full max-w-48 rounded-xl border border-border bg-card px-3 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [color-scheme:dark]" />
        </label>
        <Button variant="outline" className="h-11 w-11 shrink-0 p-0" aria-label="Próximo mês" disabled={month >= current || loading}
          onClick={() => onMonth(shiftReadingMonth(month, 1))}><ChevronRight className="h-4 w-4" aria-hidden /></Button>
      </div>
    </header>
    {loading ? <div role="status" className="rounded-2xl border border-border p-8"><span className="text-sm text-muted-foreground">Reunindo suas leituras…</span><div className="mt-4 h-32 animate-pulse rounded-xl bg-secondary motion-reduce:animate-none" /></div>
      : error ? <div role="alert" className="rounded-2xl border border-destructive/30 p-6"><h3 className="font-semibold">A retrospectiva não carregou</h3><p className="mt-2 text-sm text-muted-foreground">Seu histórico continua salvo. Tente carregar novamente.</p><Button variant="outline" className="mt-4" onClick={retry}><RefreshCw className="mr-2 h-4 w-4" aria-hidden />Tentar novamente</Button></div>
      : report ? <>
        <dl className="grid grid-cols-3 gap-3 border-b border-border pb-6">
          {([
            { label: "Capítulos", value: report.chapters, Icon: BookOpen },
            { label: "Dias de leitura", value: report.activeDays, Icon: CalendarDays },
            { label: "Obras", value: report.works, Icon: LibraryBig },
          ]).map(({ label, value, Icon }) => <div key={label} className="min-w-0"><dt className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground sm:text-sm"><Icon className="h-4 w-4 shrink-0" aria-hidden />{label}</dt><dd className="mt-2 font-display text-3xl font-bold tabular-nums sm:text-4xl">{value.toLocaleString("pt-BR")}</dd></div>)}
        </dl>
        {!report.chapters ? <div className="rounded-2xl border border-dashed border-border p-6 text-center sm:p-10"><BookOpen className="mx-auto h-8 w-8 text-violet-300" aria-hidden /><h3 className="mt-4 text-lg font-semibold">Um novo capítulo espera por você</h3><p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">Você ainda não concluiu capítulos em {readingMonthLabel(month)}. Suas próximas leituras aparecerão aqui.</p><Link to="/explorar" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground">Explorar obras</Link></div> : null}
        <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <h3 className="font-display text-lg font-semibold">Seu ritmo no mês</h3>
            <p className="mt-1 text-xs text-muted-foreground">{readingMonthLabel(month)} · horário de Brasília</p>
            <div className="mt-4 grid grid-cols-7 gap-1.5" aria-label={`Calendário de ${readingMonthLabel(month)}`}>
              {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map(day => <div key={day} className="pb-1 text-center text-[11px] text-muted-foreground">{day}</div>)}
              {Array.from({ length: offset }, (_, index) => <div key={`offset-${index}`} aria-hidden />)}
              {report.days.map(day => <div key={day.date} title={`${day.date.slice(8)}: ${day.chapters} ${day.chapters === 1 ? "capítulo" : "capítulos"}`}
                aria-label={`Dia ${Number(day.date.slice(8))}: ${day.chapters} ${day.chapters === 1 ? "capítulo" : "capítulos"}`}
                className={`flex aspect-square min-w-0 flex-col items-center justify-center rounded-lg border ${day.chapters ? "border-violet-300/25 text-violet-50" : "border-border bg-card text-muted-foreground"}`}
                style={day.chapters ? { backgroundColor: `rgb(110 69 174 / ${.25 + .55 * day.chapters / max})` } : undefined}>
                <span className="text-[11px] sm:text-sm">{Number(day.date.slice(8))}</span>
                {day.chapters > 0 && <span className="text-[10px] font-semibold leading-tight sm:text-xs">{day.chapters}</span>}
              </div>)}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">O número abaixo do dia mostra os capítulos concluídos. {report.previousChapters > 0 ? `No mês anterior, você concluiu ${report.previousChapters.toLocaleString("pt-BR")} ${report.previousChapters === 1 ? "capítulo" : "capítulos"}.` : "Não há capítulos concluídos no mês anterior."}</p>
          </div>
          <div className="space-y-7">
            <section><h3 className="font-display text-lg font-semibold">Histórias do seu mês</h3>
              {report.topWorks.length ? <ol className="mt-3 divide-y divide-border">{report.topWorks.map(work => <li key={work.id} className="flex min-w-0 items-center justify-between gap-3 py-3">
                {work.slug ? <Link to="/obra/$slug" params={{ slug: work.slug }} className="min-w-0 text-sm font-medium leading-snug hover:text-violet-200 hover:underline">{work.title}</Link> : <span className="text-sm text-muted-foreground">{work.title}</span>}
                <span className="shrink-0 text-xs text-muted-foreground">{work.chapters} cap.</span>
              </li>)}</ol> : <p className="mt-3 text-sm text-muted-foreground">As obras que você leu aparecerão aqui.</p>}
            </section>
            <section><h3 className="font-display text-lg font-semibold">Seus gêneros favoritos</h3>
              {report.genres.length ? <ul className="mt-3 space-y-3">{report.genres.map(genre => <li key={genre.name}><div className="flex items-center justify-between gap-3 text-sm"><span>{genre.name}</span><span className="text-xs text-muted-foreground">{genre.chapters} cap.</span></div><div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary" aria-hidden><div className="h-full rounded-full bg-violet-400" style={{ width: `${genre.chapters / report.chapters * 100}%` }} /></div></li>)}</ul> : <p className="mt-3 text-sm text-muted-foreground">Ainda não há gêneros para comparar.</p>}
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">Uma obra pode ter mais de um gênero. Os números usam seus capítulos concluídos, sem estimar tempo de leitura.</p>
            </section>
          </div>
        </div>
      </> : null}
  </section>;
}
