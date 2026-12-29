import { EternalSystem } from "@/components/EternalSystem";
import { DivinePacts } from "@/components/DivinePacts";
import { createFileRoute, Link, useLocation } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState, type CSSProperties } from "react";
import { Award, Coins, Crown, Lock, Search, Sparkles, Trophy, X } from "lucide-react";
import { SecretDiscovery } from "@/components/SecretDiscovery";
import { AchievementEmblem, AchievementRarity } from "@/components/AchievementEmblem";
import { AchievementCard, RewardChips } from "@/components/AchievementCard";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ACHIEVEMENT_TIERS, achievementTier, achievementProgress, displayAchievement } from "@/lib/achievement-art";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useAuth";
import { formatDate } from "@/lib/format";

export type Achievement = {
  slug?: string | null;
  id: string;
  name: string;
  description: string;
  unlock_text: string | null;
  icon: string | null;
  category: string;
  rarity: string;
  xp_reward: number;
  coin_reward: number;
  title_reward: string | null;
  cosmetic_name: string | null;
  extra_reward: string | null;
  is_secret: boolean;
  hint: string | null;
  goal: number;
  progress: number;
  unlocked_at: string | null;
  featured: boolean;
  owners_pct: number;
};

const CATEGORY_LABELS: Record<string, string> = {
  todas: "Todas",
  leitura: "Leitura",
  sequencia: "Sequência",
  favoritos: "Favoritos",
  exploracao: "Exploração",
  comunidade: "Comunidade",
  eventos: "Eventos",
  cosmeticos: "Cosméticos",
  coins: "Coins",
  assinatura: "Assinatura",
  progressao: "Progressão",
  secreta: "Secretas",
};

export const Route = createFileRoute("/_authenticated/conquistas")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Sistema — Eternal" },
      { name: "description", content: "Complete missões e receba habilidades dos deuses que acompanham suas leituras." },
    ],
  }),
  component: AchievementsPage,
});


const fmt = (value: number) => value.toLocaleString("pt-BR");

function AchievementsPage({ previewData }: { previewData?: Achievement[] }) {
  const { user } = useSession();
  const pacts = useLocation({ select: location => location.hash === "pactos" });
  const [category, setCategory] = useState("todas");
  const [rarity, setRarity] = useState("todas");
  const [status, setStatus] = useState("todas");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("original");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ["achievements", user?.id],
    enabled: !!user && !previewData,
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_achievements");
      if (error) throw error;
      return (data ?? []) as Achievement[];
    },
  });

  const earned = useQuery({
    queryKey: ["achievement-reward-totals", user?.id],
    enabled: !!user && !previewData,
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_achievement_reward_totals");
      if (error) throw error;
      return data?.[0];
    },
  });

  const achievements = useMemo(() => (previewData ?? query.data ?? []).map(displayAchievement), [previewData, query.data]);
  const unlocked = achievements.filter(a => !!a.unlocked_at);
  const totalXp = earned.data?.total_xp ?? unlocked.reduce((sum, a) => sum + a.xp_reward, 0);
  const totalCoins = earned.data?.total_coins ?? unlocked.reduce((sum, a) => sum + a.coin_reward, 0);
  const secretsFound = unlocked.filter(a => a.is_secret).length;
  const overallPct = achievements.length ? Math.round(unlocked.length / achievements.length * 100) : 0;
  const rarest = [...unlocked].sort((a, b) => a.owners_pct - b.owners_pct)[0];
  const selected = achievements.find(a => a.id === selectedId);
  const objective = achievements.filter(a=>!a.unlocked_at && !a.is_secret && a.goal>0 && a.progress>0)
    .sort((a,b)=>b.progress/b.goal-a.progress/a.goal)[0];
  const ready = !!previewData || query.isSuccess;
  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("pt-BR");
    const list = achievements.filter(a =>
      (category === "todas" || a.category === category) &&
      (rarity === "todas" || a.rarity === rarity) &&
      (status === "todas" || (status === "desbloqueadas" ? !!a.unlocked_at : !a.unlocked_at)) &&
      (!term || a.name.toLocaleLowerCase("pt-BR").includes(term) || a.description.toLocaleLowerCase("pt-BR").includes(term))
    );
    if (sort === "rarity") list.sort((a,b) => achievementTier(b.rarity).rank - achievementTier(a.rarity).rank);
    if (sort === "near") list.sort((a,b) => Number(!!a.unlocked_at) - Number(!!b.unlocked_at) || achievementProgress(b.goal,b.progress,!!b.unlocked_at) - achievementProgress(a.goal,a.progress,!!a.unlocked_at));
    if (sort === "recent") list.sort((a,b) => (b.unlocked_at ? Date.parse(b.unlocked_at) : 0) - (a.unlocked_at ? Date.parse(a.unlocked_at) : 0));
    return list;
  }, [achievements, category, rarity, status, search, sort]);
  function clearFilters() { setCategory("todas"); setRarity("todas"); setStatus("todas"); setSearch(""); setSort("original"); }
  const changed = category !== "todas" || rarity !== "todas" || status !== "todas" || !!search || sort !== "original";
  return <div className="mx-auto w-full min-w-0 max-w-6xl px-3 py-5 sm:px-6 sm:py-8">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[.2em] text-primary">Eternal RPG</p>
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Sistema</h1>
      </div>
      <nav aria-label="Seções do Sistema" className="flex rounded-2xl border border-border bg-card p-1 text-sm font-semibold">
        {[[false,"Missões"],[true,"Pactos divinos"]].map(([tab,label]) => <Link key={String(label)} to="/conquistas" hash={tab ? "pactos" : ""} hashScrollIntoView={false}
          className={"inline-flex min-h-11 items-center rounded-xl px-3 "+(pacts===tab?"bg-primary/20 text-foreground":"text-muted-foreground hover:text-foreground")}>{label}</Link>)}
      </nav>
    </div>
    {pacts ? user && <DivinePacts key={user.id} uid={user.id} /> : <>
    <header className="relative mb-5 overflow-hidden rounded-[1.5rem] border border-primary/25 bg-gradient-to-br from-card via-card to-primary/15 p-4 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1"><p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[.2em] text-primary"><Award className="h-4 w-4" aria-hidden/> Aion · Deus dos Registros</p><h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Missões permanentes</h2><p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">Aion registra seus feitos. Complete 1, 10, 25 e 50 missões para receber habilidades em Pactos divinos.</p></div>
        <SecretDiscovery kind="hidden_element"/>
      </div>
      <div className="mt-5 grid min-w-0 gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-end gap-2"><strong className="text-4xl font-black tabular-nums sm:text-5xl">{ready ? fmt(unlocked.length) : "—"}</strong><span className="pb-1 text-sm text-muted-foreground">{ready ? "de " + fmt(achievements.length) + " concluídas" : "Carregando coleção"}</span></div>
          <div className="mb-2 mt-4 flex justify-between gap-2 text-xs font-semibold"><span>Progresso geral</span><span className="text-primary">{ready ? overallPct + "%" : "—"}</span></div>
          <div role="progressbar" aria-label="Missões concluídas" aria-valuemin={0} aria-valuemax={100} aria-valuenow={ready ? overallPct : undefined} className="h-2.5 overflow-hidden rounded-full bg-background/80"><div className="gradient-eternal h-full rounded-full" style={{ width: overallPct + "%" }}/></div>
        </div>
        {rarest ? <button type="button" onClick={() => setSelectedId(rarest.id)} className="flex min-w-0 max-w-full items-center gap-3 rounded-2xl border border-border/80 bg-background/35 p-3 text-left hover:border-primary/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary sm:max-w-[300px]">
          <AchievementEmblem rarity={rarest.rarity} icon={rarest.icon} size="lg"/><span className="min-w-0"><span className="text-[10px] font-bold uppercase tracking-wider text-primary">Sua missão mais rara</span><strong className="mt-1 block break-words text-sm">{rarest.name}</strong><span className="mt-1 block text-xs text-muted-foreground">{fmt(rarest.owners_pct)}% dos leitores</span></span>
        </button> : <div className="hidden sm:block"><AchievementEmblem rarity="lendario" icon="trophy" locked size="hero"/></div>}
      </div>
      <section aria-label="Resumo das missões" className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { label: "XP conquistado", value: "+" + fmt(totalXp), icon: Sparkles, tone: "#c4b5fd" },
          { label: "Eternal Coins", value: "+" + fmt(totalCoins), icon: Coins, tone: "#fde68a" },
          { label: "Secretas encontradas", value: fmt(secretsFound), icon: Lock, tone: "#c4b5fd" },
          { label: "Em destaque", value: fmt(unlocked.filter(a => a.featured).length) + "/5", icon: StarIcon, tone: "#fde68a" },
        ].map(({ label, value, icon: Icon, tone }) => <div key={label} className="min-w-0 rounded-xl border border-border/60 bg-background/35 p-3"><Icon className="h-4 w-4" style={{ color: tone }} aria-hidden/><p className="mt-2 break-words text-xl font-black tabular-nums">{ready ? value : "—"}</p><p className="mt-0.5 text-[10px] text-muted-foreground">{label}</p></div>)}
      </section>
      {objective && <button type="button" onClick={()=>setSelectedId(objective.id)} className="mt-4 flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/25 bg-background/60 p-3 text-left text-sm">
        <span className="min-w-0 break-words"><span className="block text-xs font-semibold text-primary">Missão mais próxima</span>{objective.name}</span>
        <strong className="tabular-nums">{fmt(objective.progress)} / {fmt(objective.goal)} →</strong>
      </button>}
    </header>
      {!previewData && user && <EternalSystem total={query.data?.find(a => a.slug === "lenda-da-leitura")?.progress} key={user.id} userId={user.id} />}
    <section aria-label="Missões por raridade" className="mb-5 rounded-2xl border border-border bg-card/70 p-3 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-bold">Missões por raridade</h2>{rarity !== "todas" && <button type="button" onClick={() => setRarity("todas")} className="min-h-11 px-2 text-xs font-semibold text-primary">Ver todas</button>}</div>
      <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
        {Object.entries(ACHIEVEMENT_TIERS).map(([key, tier]) => {
          const total = achievements.filter(a => a.rarity === key).length, count = unlocked.filter(a => a.rarity === key).length;
          return <button key={key} type="button" aria-pressed={rarity === key} onClick={() => setRarity(rarity === key ? "todas" : key)} className="flex min-w-0 flex-col items-center gap-1 rounded-xl border border-border/60 bg-background/30 p-1.5 text-center hover:bg-secondary aria-pressed:ring-2 aria-pressed:ring-primary/60 sm:p-2">
            <AchievementEmblem rarity={key} icon={key === "secreto" ? "lock" : key === "mitico" ? "crown" : "gem"} size="sm" locked={count === 0} hidden={key === "secreto"}/>
            <span className="text-[10px] font-bold" style={{ color: tier.color }}>{tier.label}</span><span className="text-[10px] tabular-nums text-muted-foreground">{ready ? count + "/" + total : "—"}</span>
          </button>;
        })}
      </div>
    </section>
    <section aria-label="Filtrar missões" className="mb-5 rounded-2xl border border-border bg-card/70 p-3 sm:p-4">
      <div className="grid min-w-0 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <label className="relative min-w-0 sm:col-span-2 xl:col-span-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><input aria-label="Buscar missão" value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar missão..." className="min-h-11 w-full min-w-0 rounded-xl border border-border bg-input pl-9 pr-3 text-base outline-none focus:ring-2 focus:ring-ring sm:text-sm"/></label>
        <select aria-label="Filtrar por categoria" value={category} onChange={e => setCategory(e.target.value)} className="min-h-11 min-w-0 w-full rounded-xl border border-border bg-input px-3 text-sm">{Object.entries(CATEGORY_LABELS).map(([key,label]) => <option key={key} value={key}>{key === "todas" ? "Todas as categorias" : label}</option>)}</select>
        <select aria-label="Filtrar por raridade" value={rarity} onChange={e => setRarity(e.target.value)} className="min-h-11 min-w-0 w-full rounded-xl border border-border bg-input px-3 text-sm"><option value="todas">Todas as raridades</option>{Object.entries(ACHIEVEMENT_TIERS).map(([key,tier]) => <option key={key} value={key}>{tier.label}</option>)}</select>
        <select aria-label="Ordenar missões" value={sort} onChange={e => setSort(e.target.value)} className="min-h-11 min-w-0 w-full rounded-xl border border-border bg-input px-3 text-sm"><option value="original">Ordem do catálogo</option><option value="near">Próximas de concluir</option><option value="rarity">Maior raridade</option><option value="recent">Concluídas recentemente</option></select>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="grid min-w-0 flex-1 basis-56 grid-cols-3 gap-1 rounded-xl bg-background/50 p-1" role="group" aria-label="Filtrar por desbloqueio">
          {[["todas","Todas"],["desbloqueadas","Concluídas"],["pendentes","Pendentes"]].map(([key,label]) => <button key={key} type="button" aria-pressed={status === key} onClick={() => setStatus(key!)} className={`min-h-11 min-w-0 rounded-lg px-1 text-[11px] font-semibold sm:text-sm ${status === key ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-secondary"}`}>{label}</button>)}
        </div>
        {changed && <button type="button" onClick={clearFilters} className="inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-xs text-primary"><X className="h-4 w-4"/> Limpar filtros</button>}
      </div>
    </section>
    {!previewData && query.isError && !query.data ? <div role="alert" className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">Não foi possível carregar as missões. <button type="button" onClick={() => void query.refetch()} className="font-semibold text-primary underline">Tentar novamente</button></div>
      : !ready && !query.data ? <div role="status" aria-label="Carregando missões" className="grid gap-3 sm:grid-cols-2">{[1,2,3,4].map(i => <div key={i} className="h-56 animate-pulse rounded-2xl bg-card"/>)}</div>
      : <>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-black">Diário de missões</h2><span role="status" className="text-xs text-muted-foreground">{fmt(filtered.length)} de {fmt(achievements.length)} missões</span></div>
        {filtered.length === 0 ? <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center"><Trophy className="mx-auto h-10 w-10 text-muted-foreground"/><p className="mt-3 font-semibold">Nenhuma missão encontrada</p><button type="button" onClick={clearFilters} className="mt-3 min-h-11 px-3 text-sm text-primary">Limpar filtros</button></div> : <div className="grid min-w-0 gap-3 sm:grid-cols-2 sm:gap-4">
          {filtered.map(a => <AchievementCard key={a.id} achievement={a} categoryLabel={CATEGORY_LABELS[a.category] ?? a.category} onInspect={() => setSelectedId(a.id)}/>)}
        </div>}
      </>}
    <Dialog open={!!selected} onOpenChange={open => { if (!open) setSelectedId(null); }}>
      {selected && <DialogContent className="achievement-detail max-h-[85dvh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-2xl p-5" style={{ "--achievement-tone": achievementTier(selected.rarity).color } as CSSProperties}>
        <div className="flex flex-col items-center gap-3 pt-2 text-center"><AchievementEmblem rarity={selected.rarity} icon={selected.icon} locked={!selected.unlocked_at} hidden={selected.is_secret && !selected.unlocked_at} size="hero" celebrate={!!selected.unlocked_at}/><AchievementRarity rarity={selected.rarity}/><DialogTitle className="break-words text-xl font-black">{selected.name}</DialogTitle><DialogDescription className="break-words">{selected.description}</DialogDescription></div>
        {selected.is_secret && !selected.unlocked_at ? <div className="rounded-xl border border-border bg-card p-3 text-sm"><p className="font-semibold">Identidade e prêmios ocultos</p>{selected.hint && <p className="mt-1 text-muted-foreground">{selected.hint}</p>}</div> : <div className="space-y-3">
          <div className="rounded-xl border border-border bg-card p-3"><p className="text-xs text-muted-foreground">{selected.unlocked_at ? "Data da missão" : "Progresso"}</p><p className="mt-1 font-bold">{selected.unlocked_at ? formatDate(selected.unlocked_at) : achievementProgress(selected.goal, selected.progress, false) + "%"}</p>{selected.unlocked_at && selected.unlock_text && <p className="mt-2 text-sm italic text-muted-foreground">{selected.unlock_text}</p>}</div>
          <div><p className="mb-2 text-sm font-semibold">{selected.unlocked_at ? "Recompensas da missão" : "Recompensas ao concluir"}</p><RewardChips achievement={selected}/></div>
          <p className="text-xs text-muted-foreground">{fmt(selected.owners_pct)}% dos leitores concluíram a missão.</p>
        </div>}
        <button type="button" onClick={() => setSelectedId(null)} className="min-h-11 rounded-xl border border-border bg-card text-sm font-semibold hover:bg-secondary">Voltar às missões</button>
      </DialogContent>}
    </Dialog>
    </>}
  </div>;
}
const StarIcon = Crown;
