import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Bell, BookOpen, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Clock, Flame, Radar, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { fetchLatestUpdates } from "@/lib/api";
import { formatChapterNumber, formatRelativeDate } from "@/lib/format";
import { useSession } from "@/hooks/useAuth";
import { brazilDay, dayLabel, monthCells, monthLabel, monthOf, radarMigrationMissing, RADAR_PAGE_SIZE, releaseTime, shiftMonth, type RadarRelease, type RadarSnapshot } from "@/lib/radar";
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
    <header className="relative mb-6 overflow-hidden rounded-[1.5rem] border border-primary/20 bg-gradient-to-br from-card via-card to-primary/10 p-5 sm:p-8">
      <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-primary"><Radar className="h-4 w-4" aria-hidden /> Eternal Radar</div>
      <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Nunca perca um capítulo.</h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">Acompanhe novos lançamentos, confira o calendário da comunidade e descubra as histórias mais lidas da semana.</p>
      <Link to="/favoritos" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-background/50 px-4 text-sm font-semibold"><BookOpen className="h-4 w-4" aria-hidden /> Minha biblioteca</Link>
    </header>
    {loading || !user ? <p role="status" className="p-5 text-sm text-muted-foreground">Preparando Radar...</p> : <RadarContent key={user.id} userId={user.id} />}
  </div>;
}
function RadarContent({ userId }: { userId: string }) {
  const today = brazilDay();
  const currentMonth = monthOf(today);
  const [month, setMonth] = useState(currentMonth);
  const [day, setDay] = useState<string | null>(null);
  const [followed, setFollowed] = useState(false);
  const [unread, setUnread] = useState(false);
  const [offset, setOffset] = useState(0);
  const radar = useQuery({
    queryKey: [...radarKey(userId), month, day, followed, unread, offset],
    queryFn: () => fetchRadar(month, day, followed, unread, offset),
    staleTime: 30_000, refetchInterval: 60_000, retry: 1,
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
  return <div className="space-y-6">
    {radar.isError && !radar.data ? <section className="space-y-4">
      <div role="status" className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
        <p>{radarMigrationMissing(radar.error) ? "O calendário e os avisos serão ativados após a atualização do banco. As atualizações recentes continuam disponíveis." : "Não foi possível carregar o Radar completo."}</p>
        <Button type="button" size="sm" variant="outline" className="mt-3" onClick={() => void radar.refetch()}>Tentar novamente</Button>
      </div>
      <h2 className="text-lg font-bold">Últimos capítulos</h2>
      {fallback.isPending ? <p role="status">Carregando...</p> : fallback.isError ? <p role="alert" className="text-sm text-destructive">Não foi possível carregar capítulos.</p>
        : <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{(fallback.data ?? []).map((item) => {
          const manga = item.manga;
          if (!manga || new Date(item.published_at).getTime() > Date.now()) return null;
          return <Link key={item.id} to="/ler/$obra/$capitulo" params={{ obra: manga.slug, capitulo: String(Number(item.number)) }} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
            <Cover src={manga.cover_url} /><span className="min-w-0"><strong className="line-clamp-2 text-sm">{manga.title}</strong><span className="block text-xs text-primary">Cap. {formatChapterNumber(Number(item.number))}</span><span className="text-xs text-muted-foreground">{formatRelativeDate(item.published_at)}</span></span>
          </Link>;
        })}</div>}
    </section> : <>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtros de lançamentos">
        <Button type="button" size="sm" className="min-h-10" variant={!followed ? "primary" : "outline"} aria-pressed={!followed} onClick={() => { setFollowed(false); setOffset(0); }}>Todas as obras</Button>
        <Button type="button" size="sm" className="min-h-10" variant={followed ? "primary" : "outline"} aria-pressed={followed} onClick={() => { setFollowed(true); setOffset(0); }}><Bell className="h-4 w-4" aria-hidden /> Acompanhadas</Button>
        <Button type="button" size="sm" className="min-h-10" variant={unread ? "primary" : "outline"} aria-pressed={unread} onClick={() => { setUnread((v) => !v); setOffset(0); }}>Só não lidos</Button>
        <Button type="button" variant="ghost" size="icon" aria-label="Atualizar Radar" className="ml-auto" disabled={radar.isFetching} onClick={() => void radar.refetch()}><RefreshCw className={"h-4 w-4 " + (radar.isFetching ? "motion-safe:animate-spin" : "")} /></Button>
      </div>
      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_370px]">
        <div className="min-w-0 space-y-5">
          <section className="rounded-2xl border border-border bg-card p-3 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-bold sm:text-lg"><CalendarDays className="h-5 w-5 text-primary" aria-hidden /> Calendário de lançamentos</h2>
              <Button type="button" size="sm" variant="ghost" onClick={() => { setMonth(currentMonth); setDay(today); setOffset(0); }}>Hoje</Button>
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
                  onClick={() => { setDay(value === day ? null : value); setOffset(0); }}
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
          </section>
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><h2 className="text-lg font-bold capitalize">{day ? dayLabel(day) : "Últimos lançamentos"}</h2><p className="text-xs text-muted-foreground">{radar.data ? radar.data.total + " capítulos" : "Consultando capítulos..."}</p></div>
              {day && <Button type="button" size="sm" variant="outline" onClick={() => { setDay(null); setOffset(0); }}>Ver recentes</Button>}
            </div>
            {radar.isPending ? <div role="status" className="grid gap-3 sm:grid-cols-2">{Array.from({ length: 4 }, (_, i) => <div key={i} className="h-28 animate-pulse rounded-xl bg-card" />)}</div>
              : radar.data?.releases.length ? <div className="grid gap-3 sm:grid-cols-2">{radar.data.releases.map((item) => <ReleaseCard key={item.id} release={item} />)}</div>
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
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Favoritos recebem avisos automaticamente. Você também pode ativar ou silenciar os avisos na página de cada obra. O sino verifica os lançamentos quando você usa o site.</p>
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
function ReleaseCard({ release }: { release: RadarRelease }) {
  return <Link {...(release.scheduled ? { to: "/obra/$slug" as const, params: { slug: release.slug } } : { to: "/ler/$obra/$capitulo" as const, params: { obra: release.slug, capitulo: String(release.number) } })}
    className="group flex min-w-0 gap-3 rounded-xl border border-border bg-card p-3 transition hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
    <Cover src={release.cover_url} />
    <div className="min-w-0 flex-1">
      <p className="line-clamp-2 text-sm font-bold group-hover:text-primary">{release.title}</p>
      <p className="mt-1 text-xs font-semibold text-primary">Capítulo {formatChapterNumber(release.number)}</p>
      <p className="mt-1 text-xs text-muted-foreground">{release.scheduled ? "Agendado · " + releaseTime(release.published_at) : formatRelativeDate(release.published_at)}</p>
      <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-medium">
        {release.scheduled ? <span className="inline-flex items-center gap-1 text-primary"><Clock className="h-3 w-3" /> Em breve</span>
          : release.is_read ? <span className="inline-flex items-center gap-1 text-emerald-400"><CheckCircle2 className="h-3 w-3" /> Lido</span> : <span className="rounded bg-primary/10 px-1.5 py-0.5 text-primary">Não lido</span>}
        {release.followed && <span className="text-muted-foreground">Acompanhada</span>}
        {release.return_after_gap && <span className="inline-flex items-center gap-1 text-amber-300"><Sparkles className="h-3 w-3" /> Após 30+ dias de pausa</span>}
      </div>
    </div>
  </Link>;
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
