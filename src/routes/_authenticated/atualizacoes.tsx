import { snapshot, recoverRead, pollDelay } from "@/lib/optimized-reads";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Bell, BookOpen, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Clock, Flame, Radar, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { fetchLatestUpdates } from "@/lib/api";
import { formatChapterNumber, formatRelativeDate } from "@/lib/format";
import { useSession } from "@/hooks/useAuth";
import { brazilDay, previousDay, dayLabel, monthCells, monthLabel, monthOf, radarMigrationMissing, RADAR_PAGE_SIZE, releaseTime, shiftMonth, type RadarRelease, type RadarSnapshot } from "@/lib/radar";
import { fetchRadar, radarKey } from "@/lib/radar-api";

export const Route = createFileRoute("/_authenticated/atualizacoes")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Eternal Radar — Lançamentos" },
    { name: "description", content: "Calendário real de lançamentos, obras acompanhadas e capítulos pendentes." },
    { property: "og:title", content: "Eternal Radar" },
  ] }),
  component: UpdatesPage,
});

function UpdatesPage() {
  const { user, loading } = useSession();
  return <div className="mx-auto w-full min-w-0 max-w-7xl px-3 py-5 sm:px-6 sm:py-8">
    <header className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3 sm:mb-5 sm:pb-5">
      <div>
        <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-primary"><Radar size={16} aria-hidden /> Eternal Radar</div>
        <h1 className="text-2xl font-black tracking-tight sm:text-4xl">Lançamentos</h1>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link to="/historico" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-3 text-sm font-semibold hover:bg-secondary" title="Histórico"><Clock size={18} aria-hidden/><span className="sr-only sm:not-sr-only">Histórico</span></Link>
        <Link to="/favoritos" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary/10 px-3 text-sm font-semibold text-primary hover:bg-primary/20" title="Biblioteca"><BookOpen size={18} aria-hidden/><span className="sr-only sm:not-sr-only">Biblioteca</span></Link>
      </div>
    </header>
    {loading || !user ? <p role="status" className="p-5 text-sm text-muted-foreground">Preparando Radar...</p> : <RadarContent key={user.id} userId={user.id} />}
  </div>;
}
function RadarContent({ userId }: { userId: string }) {
  const today = brazilDay();
  const currentMonth = monthOf(today);
  const [month, setMonth] = useState(currentMonth);
  const [day, setDay] = useState<string | null>(null);
  const [calendar, openCalendar] = useState(false);
  const yesterday = previousDay(today);
  function pickDate(value: string | null) {
    setMonth(value ? monthOf(value) : currentMonth);
    setDay(value); setOffset(0); openCalendar(false);
  }
  const [followed, setFollowed] = useState(false);
  const [unread, setUnread] = useState(false);
  const [offset, setOffset] = useState(0);
  const radar = useQuery({
    queryKey: [...radarKey(userId), month, day, followed, unread, offset],
    queryFn: ({ signal }) => snapshot(request => fetchRadar(month, day, followed, unread, offset, request), signal),
    staleTime: 30_000, refetchInterval: q => pollDelay(60_000, q.state.status === "error" ? 1 : 0), ...recoverRead,
  });
  const fallback = useQuery({
    queryKey: ["updates", "all"], enabled: radar.isError && !radar.data,
    queryFn: () => fetchLatestUpdates(40),
  });
  const byDay = new Map(radar.data?.days.map((row) => [row.day, row]) ?? []);
  const minMonth = shiftMonth(currentMonth, -12);
  const maxMonth = shiftMonth(currentMonth, 3);
  function changeMonth(delta: number) {
    const next = shiftMonth(month, delta);
    if (next < minMonth || next > maxMonth) return;
    setMonth(next); setDay(null); setOffset(0);
  }
  return <div className="space-y-3 sm:space-y-6">
    {radar.isError && !radar.data ? <section className="space-y-4">
      <div role="status" className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
        <p>{radarMigrationMissing(radar.error) ? "O calendário e os avisos serão ativados após a atualização do banco. As atualizações recentes continuam disponíveis." : "Não foi possível carregar o Radar completo."}</p>
        <Button type="button" size="sm" variant="outline" className="mt-3" onClick={() => void radar.refetch()}>Tentar novamente</Button>
      </div>
      <h2 className="text-lg font-bold">Últimos capítulos</h2>
      {fallback.isPending ? <p role="status">Carregando...</p> : fallback.isError ? <p role="alert" className="text-sm text-destructive">Não foi possível carregar capítulos.</p>
        : <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{(fallback.data ?? []).map((item) => {
          const manga = item.manga;
          if (!manga || new Date(item.published_at).getTime() > fallback.dataUpdatedAt) return null;
          return <Link key={item.id} to="/ler/$obra/$capitulo" params={{ obra: manga.slug, capitulo: String(Number(item.number)) }} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
            <Cover src={manga.cover_url} /><span className="min-w-0"><strong className="line-clamp-2 text-sm">{manga.title}</strong><span className="block text-xs text-primary">Cap. {formatChapterNumber(Number(item.number))}</span><span className="text-xs text-muted-foreground">{formatRelativeDate(item.published_at)}</span></span>
          </Link>;
        })}</div>}
    </section> : <>
      <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1 sm:gap-2" role="group" aria-label="Filtros de lançamentos">
        <Button type="button" size="sm" className="min-h-11 px-2 text-xs sm:px-3 sm:text-sm" variant={!followed ? "primary" : "outline"} aria-pressed={!followed} onClick={() => { setFollowed(false); setOffset(0); }}><span>Todas<span className="sr-only sm:not-sr-only"> as obras</span></span></Button>
        <Button type="button" size="sm" className="min-h-11 px-2 text-xs sm:px-3 sm:text-sm" variant={followed ? "primary" : "outline"} aria-pressed={followed} onClick={() => { setFollowed(true); setOffset(0); }}><Bell className="hidden h-4 w-4 sm:block" aria-hidden /> Acompanhadas</Button>
        <Button type="button" size="sm" className="min-h-11 px-2 text-xs sm:px-3 sm:text-sm" variant={unread ? "primary" : "outline"} aria-pressed={unread} onClick={() => { setUnread((v) => !v); setOffset(0); }}>Só não lidos</Button>
        <Button type="button" variant="ghost" size="icon" aria-label="Atualizar Radar" className="ml-auto size-11" disabled={radar.isFetching} onClick={() => void radar.refetch()}><RefreshCw className={"h-4 w-4 " + (radar.isFetching ? "motion-safe:animate-spin" : "")} /></Button>
      </div>
      <div className="flex flex-wrap items-center gap-1 text-xs font-semibold sm:text-sm" role="group" aria-label="Período dos lançamentos">
        {([["Recentes",null],["Hoje",today],["Ontem",yesterday]] as const).map(([label,date])=>
          <button key={label} type="button" aria-pressed={day===date} className="min-h-11 rounded-lg px-2 text-muted-foreground sm:px-3 hover:bg-secondary aria-pressed:bg-primary/10 aria-pressed:text-primary" onClick={()=>pickDate(date)}>{label}</button>)}
        <button type="button" aria-expanded={calendar} className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-primary hover:bg-secondary sm:px-3" onClick={()=>openCalendar(!calendar)}>
          <CalendarDays size={17}/> Calendário
        </button>
      </div>
      </div>
      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_370px]">
        <div className="min-w-0 space-y-5">
          {calendar && <section className="rounded-2xl border border-border bg-card p-3 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-bold sm:text-lg"><CalendarDays className="h-5 w-5 text-primary" aria-hidden /> Calendário de lançamentos</h2>
              <Button type="button" size="sm" variant="ghost" onClick={() => { pickDate(today); }}>Ir para hoje</Button>
            </div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <Button type="button" size="icon" variant="outline" aria-label="Mês anterior" disabled={month <= minMonth} onClick={() => changeMonth(-1)}><ChevronLeft className="h-4 w-4" /></Button>
              <span className="text-center text-sm font-bold capitalize">{monthLabel(month)}</span>
              <Button type="button" size="icon" variant="outline" aria-label="Próximo mês" disabled={month >= maxMonth} onClick={() => changeMonth(1)}><ChevronRight className="h-4 w-4" /></Button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center sm:gap-2">
              {["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"].map((label) => <span key={label} className="py-1 text-[10px] font-semibold text-muted-foreground sm:text-xs">{label}</span>)}
              {monthCells(month).map((value, index) => {
                if (!value) return <span key={"blank-" + index} />;
                const info = byDay.get(value);
                const count = (info?.released ?? 0) + (info?.scheduled ?? 0);
                return <button type="button" key={value} aria-label={dayLabel(value) + ": " + (radar.isPending ? "carregando" : count + " lançamentos")}
                  aria-pressed={day === value} aria-current={value === today ? "date" : undefined}
                  onClick={() => { pickDate(value === day ? null : value); }}
                  className={`flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-lg border py-1 text-xs transition sm:min-h-16 sm:text-sm ${value === day ? "border-primary bg-primary/15 text-primary" : value === today ? "border-primary/40 bg-background" : "border-border bg-background/40 hover:bg-secondary"}`}>
                  <span className="font-semibold">{Number(value.slice(-2))}</span>
                  {!radar.isPending && <span className="flex min-h-4 items-center gap-0.5 text-[10px] font-bold tabular-nums sm:text-xs">
                    {info?.released ? <span className="text-emerald-400">{info.released}</span> : null}
                    {info?.scheduled ? <span className="text-primary">{info.scheduled}</span> : null}
                  </span>}
                </button>;
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
              <span><span className="text-emerald-400">●</span> Publicados</span><span><span className="text-primary">●</span> Agendados</span><span>Horário de Brasília</span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Datas confirmadas pela equipe. Não mostramos rascunhos nem inventamos previsões.</p>
          </section>}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><h2 className="text-lg font-bold first-letter:uppercase">{day ? dayLabel(day) : "Últimos lançamentos"}</h2><p className="text-xs text-muted-foreground">{radar.data ? radar.data.total + (radar.data.total === 1 ? " capítulo" : " capítulos") : "Consultando capítulos..."}</p></div>
              {day && <Button type="button" size="sm" variant="outline" onClick={() => pickDate(null)}>Ver recentes</Button>}
            </div>
            {radar.isPending ? <div role="status" className="grid gap-3 sm:grid-cols-2">{Array.from({ length: 4 }, (_, i) => <div key={i} className="h-28 animate-pulse rounded-xl bg-card" />)}</div>
              : radar.data?.releases.length ? <ReleaseFeed rows={radar.data.releases} showDays={!day} today={today} yesterday={yesterday} />
              : <div className="rounded-xl border border-dashed border-border bg-card/40 p-8 text-center"><CalendarDays className="mx-auto h-8 w-8 text-muted-foreground" /><h3 className="mt-3 font-semibold">Nenhum capítulo neste filtro</h3><p className="mt-1 text-sm text-muted-foreground">Escolha outra data ou altere os filtros. Novas publicações aparecerão aqui.</p></div>}
            {radar.data && radar.data.total > RADAR_PAGE_SIZE && <div className="flex flex-wrap justify-center gap-3">
              <Button type="button" size="sm" variant="outline" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - RADAR_PAGE_SIZE))}>Anterior</Button>
              <span className="self-center text-xs text-muted-foreground">{Math.floor(offset / RADAR_PAGE_SIZE) + 1} de {Math.ceil(radar.data.total / RADAR_PAGE_SIZE)}</span>
              <Button type="button" size="sm" variant="outline" disabled={offset + RADAR_PAGE_SIZE >= radar.data.total || offset >= 10000} onClick={() => setOffset(offset + RADAR_PAGE_SIZE)}>Próxima</Button>
            </div>}
          </section>
        </div>
        <aside className="min-w-0 space-y-4">
          <Trending data={radar.data} loading={radar.isPending} />
          <section className="rounded-2xl border border-border bg-card p-4"><h2 className="flex items-center gap-2 font-bold"><Bell className="h-5 w-5 text-primary" /> Avisos de capítulos</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Favoritos recebem avisos automaticamente. Você também pode ativar ou silenciar os avisos nos favoritos ou na página da obra. O sino verifica os lançamentos quando você usa o site.</p>
            <p className="mt-2 text-xs text-muted-foreground">Avisos internos dos últimos 30 dias, agrupados por obra, sem repetir capítulos. Não são notificações push.</p>
          </section>
        </aside>
      </div>
    </>}
  </div>;
}
function Cover({ src }: { src: string | null }) {
  return <div className="relative h-[84px] w-14 shrink-0 overflow-hidden rounded-lg bg-secondary">
    {src ? <img src={src} alt="" width={112} height={168} loading="lazy" decoding="async" className="h-full w-full object-cover" /> : <BookOpen className="absolute inset-0 m-auto h-5 w-5 text-muted-foreground" aria-hidden />}
  </div>;
}
function ReleaseFeed({ rows, showDays, today, yesterday }: { showDays:boolean; rows: RadarRelease[]; today:string; yesterday:string }) {
  const days = new Map<string,Map<string,RadarRelease[]>>();
  for(const row of rows){
    const works=days.get(row.release_day) ?? new Map<string,RadarRelease[]>();
    const group=works.get(row.manga_id) ?? [];
    group.push(row);
    works.set(row.manga_id,group);
    days.set(row.release_day,works);
  }
  return <div className="space-y-6">
    {Array.from(days,([date,works])=><div key={date}>
      {showDays && <h3 className="mb-3 flex items-center gap-3 text-sm font-bold">
        <span className="size-2 rounded-full bg-primary"/>
        <span className="first-letter:uppercase">{date===today?"Hoje":date===yesterday?"Ontem":dayLabel(date)}</span>
        <span className="h-px flex-1 bg-border"/>
      </h3>}
      <div className="space-y-3">{Array.from(works,([id,group])=><ReleaseCard key={id} group={group}/>)}</div>
    </div>)}
  </div>;
}
function ReleaseCard({ group }: { group: RadarRelease[] }) {
  const [expanded,expand]=useState(false);
  const first=group[0]!;
  const ordered=[...group].sort((a,b)=>Number(a.scheduled)-Number(b.scheduled)||b.number-a.number);
  const published=ordered.find(row=>!row.scheduled);
  return <article className="flex min-w-0 items-start gap-3 rounded-2xl border border-border bg-card p-3 transition hover:border-primary/40 sm:gap-4 sm:p-4">
    <Cover src={first.cover_url}/>
    <div className="min-w-0 flex-1">
      <Link to="/obra/$slug" params={{slug:first.slug}} className="line-clamp-2 break-words text-base font-bold leading-tight hover:text-primary">{first.title}</Link>
      <div className="mb-2 mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {published && <span>{formatRelativeDate(published.published_at)}</span>}
        {first.followed && <span className="inline-flex items-center gap-1 text-primary"><Bell size={12}/> Acompanhada</span>}
        {group.some(item=>item.return_after_gap) && <span className="inline-flex items-center gap-1 text-amber-400"><Sparkles size={13}/> Voltou após 30+ dias</span>}
      </div>
      <div className="flex flex-wrap gap-2">
        {(expanded?ordered:ordered.slice(0,4)).map(release=><Link key={release.id}
          {...(release.scheduled ? { to: "/obra/$slug" as const, params: { slug: release.slug } } : { to: "/ler/$obra/$capitulo" as const, params: { obra: release.slug, capitulo: String(release.number) } })}
          aria-label={release.title+" · Capítulo "+formatChapterNumber(release.number)+(release.scheduled?" · Agendado às "+releaseTime(release.published_at):release.is_read?" · Lido":" · Não lido")}
          className={"inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition hover:border-primary "+(release.scheduled?"border-dashed border-border text-muted-foreground":release.is_read?"border-border bg-secondary/50 text-muted-foreground":"border-primary/20 bg-primary/10 text-primary")}>
          {release.scheduled?<Clock size={14}/>:release.is_read?<CheckCircle2 size={14} className="text-emerald-400"/>:null}
          Cap. {formatChapterNumber(release.number)}{release.scheduled?" · Agendado "+releaseTime(release.published_at):""}
        </Link>)}
        {group.length>4 && <button type="button" className="min-h-11 rounded-xl px-3 text-xs font-bold text-primary hover:bg-secondary" aria-expanded={expanded} onClick={()=>expand(!expanded)}>{expanded?"Recolher":"+"+(group.length-4)+" mais"}</button>}
      </div>
    </div>
  </article>;
}
function Trending({ data, loading }: { data: RadarSnapshot | undefined; loading: boolean }) {
  return <section className="rounded-2xl border border-border bg-card p-4">
    <h2 className="flex items-center gap-2 text-lg font-bold"><Flame className="h-5 w-5 text-orange-400" aria-hidden /> Em alta</h2>
    <p className="mt-1 text-xs text-muted-foreground">Capítulos validados nos últimos 7 dias.</p>
    {loading ? <p role="status" className="mt-4 text-sm text-muted-foreground">Calculando...</p>
      : data?.trending.length ? <ol className="mt-3 space-y-2">{data.trending.map((item, index) => <li key={item.manga_id}>
        <Link to="/obra/$slug" params={{ slug: item.slug }} className="flex min-w-0 items-center gap-3 rounded-xl border border-border p-2.5 hover:bg-secondary">
          <span className="w-5 shrink-0 text-center text-lg font-black text-primary">{index + 1}</span>
          <Cover src={item.cover_url} />
          <span className="min-w-0 flex-1"><strong className="line-clamp-2 text-sm">{item.title}</strong><span className="mt-1 block text-xs text-muted-foreground">{item.reads} leituras validadas</span></span>
        </Link>
      </li>)}</ol> : <p className="mt-4 text-sm text-muted-foreground">Ainda não há leituras validadas nesta semana.</p>}
  </section>;
}
