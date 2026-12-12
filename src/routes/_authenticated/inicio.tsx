import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, Flame, Sparkles, WandSparkles } from "lucide-react";

import { Button } from "@/components/common/EButton";
import { MangaGrid, MangaGridSkeleton } from "@/components/MangaGrid";
import { SectionTitle } from "@/components/PageHeader";
import { DragonSequenceWidget } from "@/components/DragonSequenceWidget";
import { fetchCatalog, fetchHistory, fetchLatestUpdates } from "@/lib/api";
import { formatChapterNumber, formatRelativeDate } from "@/lib/format";
import { useProfile, useSession } from "@/hooks/useAuth";
import { levelProgress } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/inicio")({
  head: () => ({
    meta: [
      { title: "Início — Eternal Reading" },
      { name: "description", content: "Continue suas leituras, descubra novas obras e acompanhe as atualizações da Eternal Reading." },
      { property: "og:title", content: "Início — Eternal Reading" },
      { property: "og:description", content: "Sua central de leitura na comunidade Eternal." },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { user } = useSession();
  const { data: profile } = useProfile(user);
  const featured = useQuery({ queryKey: ["catalog", "featured"], queryFn: () => fetchCatalog({ sort: "updated" }) });
  const popular = useQuery({ queryKey: ["catalog", "popular"], queryFn: () => fetchCatalog({ sort: "popular" }) });
  const updates = useQuery({ queryKey: ["updates"], queryFn: () => fetchLatestUpdates(8) });
  const history = useQuery({
    queryKey: ["history", user?.id],
    enabled: !!user,
    queryFn: () => fetchHistory(user!.id),
  });
  const hero = featured.data?.find((m) => m.featured) ?? featured.data?.[0];
  const progress = profile ? levelProgress(profile.xp, profile.level) : null;
  const latest = (updates.data ?? []).slice(0, 4);
  const displayName = profile?.display_name ?? profile?.username ?? "leitor";

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-8">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">Sua biblioteca, suas próximas histórias.</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Olá, {displayName}</h1>
        </div>
        <Link to="/explorar" className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/10">
          Explorar catálogo <ArrowRight className="h-4 w-4" />
        </Link>
      </header>

      <section className="mb-10 overflow-hidden rounded-2xl border border-border bg-card">
        {hero ? (
          <div className="grid items-center gap-5 p-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-7 sm:p-6 lg:grid-cols-[190px_minmax(0,1fr)] lg:p-8">
            <Link to="/obra/$slug" params={{ slug: hero.slug }} className="mx-auto block w-[112px] shrink-0 sm:w-[150px] lg:w-[170px]">
              {hero.cover_url ? (
                <img src={hero.cover_url} alt={`Capa de ${hero.title}`} className="aspect-[2/3] w-full rounded-xl object-cover shadow-lg" />
              ) : (
                <div className="grid aspect-[2/3] w-full place-items-center rounded-xl bg-surface-2 text-muted-foreground"><BookOpen className="h-10 w-10" /></div>
              )}
            </Link>
            <div className="min-w-0 py-1 text-center sm:text-left">
              <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-primary">
                <Sparkles className="h-3.5 w-3.5" /> Em destaque
              </div>
              <h2 className="text-xl font-bold leading-tight tracking-tight sm:text-2xl lg:text-3xl">{hero.title}</h2>
              <p className="mt-2 line-clamp-3 max-w-2xl text-sm leading-6 text-muted-foreground">
                {hero.synopsis || "Conheça esta obra e descubra uma nova história para acompanhar."}
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                {hero.genres?.slice(0, 3).map((genre) => (
                  <span key={genre.name} className="rounded-full border border-border bg-background px-2.5 py-1 text-xs text-muted-foreground">{genre.name}</span>
                ))}
                {hero.status ? <span className="rounded-full border border-border bg-background px-2.5 py-1 text-xs text-muted-foreground">{String(hero.status)}</span> : null}
              </div>
              <div className="mt-5 flex flex-wrap justify-center gap-2 sm:justify-start">
                <Link to="/obra/$slug" params={{ slug: hero.slug }}>
                  <Button className="gap-2">Ver obra <ArrowRight className="h-4 w-4" /></Button>
                </Link>
                <Link to="/explorar">
                  <Button variant="outline">Ver catálogo</Button>
                </Link>
              </div>
            </div>
          </div>
        ) : featured.isLoading ? (
          <div className="flex items-center gap-4 p-6"><div className="h-40 w-28 animate-pulse rounded-xl bg-surface-2" /><div className="flex-1 space-y-3"><div className="h-5 w-1/3 animate-pulse rounded bg-surface-2" /><div className="h-4 w-2/3 animate-pulse rounded bg-surface-2" /></div></div>
        ) : (
          <div className="p-8 text-center"><BookOpen className="mx-auto mb-3 h-8 w-8 text-muted-foreground" /><p className="font-semibold">Novas histórias em breve</p><p className="mt-1 text-sm text-muted-foreground">Explore o catálogo para encontrar sua próxima leitura.</p></div>
        )}
      </section>

      {history.data && history.data.length > 0 ? (
        <section className="mb-10">
          <SectionTitle action={<Link to="/historico" className="text-sm text-primary hover:underline">Ver histórico</Link>}>Continue lendo</SectionTitle>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {history.data.slice(0, 4).map((h) => {
              const manga = h.manga as { slug: string; title: string; cover_url: string | null } | null;
              const chapter = h.chapter as { number: number } | null;
              if (!manga) return null;
              return (
                <Link key={manga.slug} {...(chapter && h.progress < 100 ? { to: "/ler/$obra/$capitulo" as const, params: { obra: manga.slug, capitulo: String(Number(chapter.number)) } } : { to: "/obra/$slug" as const, params: { slug: manga.slug } })} className="group flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/40 hover:bg-surface">
                  {manga.cover_url ? <img src={manga.cover_url} alt="" loading="lazy" className="h-16 w-11 rounded-md object-cover" /> : <div className="grid h-16 w-11 place-items-center rounded-md bg-surface-2"><BookOpen className="h-4 w-4 text-muted-foreground" /></div>}
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold group-hover:text-primary">{manga.title}</p><p className="mt-1 text-xs text-muted-foreground">Cap. {chapter ? formatChapterNumber(Number(chapter.number)) : "—"} · {Math.min(100, Math.max(0, h.progress))}%</p><div className="mt-2 h-1 overflow-hidden rounded-full bg-secondary"><div className="gradient-eternal h-full" style={{ width: Math.min(100, Math.max(0, h.progress)) + "%" }} /></div></div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="mb-10">
        <SectionTitle><span className="inline-flex items-center gap-2"><Flame className="h-5 w-5 text-orange-400" aria-hidden /> Em alta na Eternal</span></SectionTitle>
        {popular.isLoading ? <MangaGridSkeleton count={6} /> : <MangaGrid items={(popular.data ?? []).slice(0, 6)} />}
      </section>

      <section className="mb-10">
        <SectionTitle action={<Link to="/atualizacoes" className="text-sm text-primary hover:underline">Ver todas</Link>}>Atualizações recentes</SectionTitle>
        {updates.isLoading ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-28 animate-pulse rounded-xl border border-border bg-card" />)}</div> :
          latest.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{latest.map((u) => {
            const manga = u.manga as { slug: string; title: string; cover_url: string | null; scan: { name: string } | null } | null;
            if (!manga) return null;
            return <Link key={u.id} to="/obra/$slug" params={{ slug: manga.slug }} className="group flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/40 hover:bg-surface">
              {manga.cover_url ? <img src={manga.cover_url} alt={`Capa de ${manga.title}`} loading="lazy" className="h-20 w-14 rounded-lg object-cover" /> : <div className="grid h-20 w-14 place-items-center rounded-lg bg-surface-2"><BookOpen className="h-5 w-5 text-muted-foreground" /></div>}
              <div className="min-w-0"><p className="line-clamp-2 text-sm font-semibold group-hover:text-primary">{manga.title}</p><p className="mt-1 text-xs text-primary">Cap. {formatChapterNumber(Number(u.number))}</p><p className="mt-1 text-xs text-muted-foreground">{formatRelativeDate(u.published_at)}</p><p className="mt-1 truncate text-[11px] text-muted-foreground">{manga.scan?.name}</p></div>
            </Link>;
          })}</div> : <p className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">Nenhuma atualização recente disponível.</p>}
      </section>

      <section className="mb-10">
        <SectionTitle action={<Link to="/explorar" className="text-sm text-primary hover:underline">Ver catálogo</Link>}>Descubra novas histórias</SectionTitle>
        {featured.isLoading ? <MangaGridSkeleton count={6} /> : <MangaGrid items={(featured.data ?? []).slice(0, 6)} />}
      </section>

      <section className="mb-10 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Sua jornada</p>
          <h2 className="mt-2 text-lg font-bold">Seu histórico de leitura</h2>
          <p className="mt-1 text-sm text-muted-foreground">{history.data?.length ?? 0} obra(s) no seu histórico.</p>
          <Link to="/me" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">Acessar meu espaço <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Nível de leitor</p>
          <p className="mt-2 text-3xl font-bold tracking-tight">Nv. {profile?.level ?? 1}</p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${progress?.pct ?? 0}%` }} /></div>
          <p className="mt-2 text-xs text-muted-foreground">{profile?.xp ?? 0} XP • faltam {Math.max(0, (progress?.next ?? 100) - (profile?.xp ?? 0))} XP para o próximo nível</p>
          <Link to="/me" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">Ver meu perfil <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>

      <div className="mx-auto mb-10 max-w-4xl">
        <DragonSequenceWidget compact />
      </div>

      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3"><span className="rounded-xl bg-primary/10 p-3 text-primary"><WandSparkles className="h-5 w-5" /></span><div><h2 className="font-bold">Não sabe o que ler agora?</h2><p className="mt-1 text-sm text-muted-foreground">Deixe a Eternal encontrar uma história que combine com você.</p></div></div>
        <Link to="/me-surpreenda" className="shrink-0"><Button className="gap-2">Me surpreenda <Sparkles className="h-4 w-4" /></Button></Link>
      </section>
    </div>
  );
}
