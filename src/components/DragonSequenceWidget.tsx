import { useId, useMemo } from "react";
import { useVisibleAnim } from "@/lib/cosmetics";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  CalendarCheck,
  Check,
  ChevronRight,
  Crown,
  Flame,
  Heart,
  RefreshCw,
  Shield,
  Sparkles,
  Trophy,
} from "lucide-react";

import { useSession } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { usePremiumAppearance } from "@/components/premium/PremiumAppearanceContext";
import { PREMIUM_SKINS, type PremiumSkinId } from "@/lib/premium/presentation";

interface DragonSequenceStats {
  current_streak: number;
  best_streak: number;
  active_days: number;
  sequence_points: number;
  last_read_on: string | null;
  read_today: boolean;
  week_read_days: string[];
}

const EMPTY_STATS: DragonSequenceStats = {
  current_streak: 0,
  best_streak: 0,
  active_days: 0,
  sequence_points: 0,
  last_read_on: null,
  read_today: false,
  week_read_days: [],
};

const stages = [
  { points: 0, title: "Ovinho Eterno", subtitle: "Um pequeno mistério está prestes a despertar.", next: 10, color: "text-violet-300" },
  { points: 10, title: "Dragãozinho", subtitle: "Fagulha abriu os olhinhos! Cuide dele com uma leitura por dia.", next: 50, color: "text-emerald-300" },
  { points: 50, title: "Filhote flamejante", subtitle: "Sua chama está crescendo junto com a sua biblioteca.", next: 150, color: "text-cyan-300" },
  { points: 150, title: "Dragão jovem", subtitle: "As asas estão ficando fortes. Continue a jornada!", next: 300, color: "text-sky-300" },
  { points: 300, title: "Guardião da Eternal", subtitle: "Um guardião de verdade, criado pela sua constância.", next: 600, color: "text-violet-300" },
  { points: 600, title: "Dragão ancestral", subtitle: "Sua presença já deixou uma marca na Eternal.", next: 1000, color: "text-amber-300" },
  { points: 1000, title: "Dragão celestial", subtitle: "Uma lenda viva! Sua chama alcançou o estágio máximo.", next: null, color: "text-fuchsia-300" },
] as const;

function todayInBrazil() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function dateKeyOffset(today: string, offset: number) {
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function weekday(dateKey: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "short",
    timeZone: "UTC",
  }).format(new Date(`${dateKey}T12:00:00Z`)).replace(".", "");
}

function useDragonSequence() {
  const { user } = useSession();
  return useQuery({
    queryKey: ["dragon-sequence-stats", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<DragonSequenceStats> => {
      const { data, error } = await supabase.rpc("dragon_sequence_stats");
      if (error) throw error;
      const row = data?.[0];
      if (!row) return EMPTY_STATS;
      return {
        current_streak: Number(row.current_streak) || 0,
        best_streak: Number(row.best_streak) || 0,
        active_days: Number(row.active_days) || 0,
        sequence_points: Number(row.sequence_points) || 0,
        last_read_on: row.last_read_on,
        read_today: Boolean(row.read_today),
        week_read_days: row.week_read_days ?? [],
      };
    },
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
}

type DragonFactionTheme = {
  slug: string;
  name: string;
  accent_color: string;
  isChampion: boolean;
  championSeasonName: string | null;
};

function useDragonFactionTheme() {
  const { user } = useSession();
  return useQuery({
    queryKey: ["dragon-faction-theme", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<DragonFactionTheme | null> => {
      const { data: membership, error: membershipError } = await supabase
        .from("user_factions")
        .select("faction_slug")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (membershipError) throw membershipError;
      if (!membership) return null;

      const [factionResult, awardsResult] = await Promise.all([
        supabase
          .from("factions")
          .select("slug, name, accent_color")
          .eq("slug", membership.faction_slug)
          .maybeSingle(),
        supabase
          .from("faction_season_rewards")
          .select("season_id")
          .eq("user_id", user!.id)
          .eq("faction_slug", membership.faction_slug)
          .eq("reward_key", "champion_dragon")
          .order("granted_at", { ascending: false })
          .limit(5),
      ]);
      if (factionResult.error) throw factionResult.error;
      if (awardsResult.error) throw awardsResult.error;
      if (!factionResult.data) return null;

      let championSeasonName: string | null = null;
      const championSeasonIds = [...new Set((awardsResult.data ?? []).map((award) => award.season_id))];
      if (championSeasonIds.length) {
        const { data: seasons, error: seasonsError } = await supabase
          .from("faction_seasons")
          .select("id, name")
          .in("id", championSeasonIds);
        if (seasonsError) throw seasonsError;
        const nameById = new Map((seasons ?? []).map((season) => [season.id, season.name]));
        championSeasonName = championSeasonIds.map((id) => nameById.get(id)).find(Boolean) ?? null;
      }

      return {
        ...factionResult.data,
        isChampion: championSeasonIds.length > 0,
        championSeasonName,
      };
    },
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });
}

export function DragonSequenceWidget({ compact = false }: { compact?: boolean }) {
  const query = useDragonSequence();
  const { skin } = usePremiumAppearance();
  const factionThemeQuery = useDragonFactionTheme();
  const factionTheme = factionThemeQuery.data ?? null;
  const stats = query.data ?? EMPTY_STATS;
  const stageIndex = stages.reduce((index, stage, current) => (
    stats.sequence_points >= stage.points ? current : index
  ), 0);
  const stage = stages[stageIndex]!;
  const nextStage = stage.next === null ? null : stages[stageIndex + 1]!;
  const progressToNext = nextStage
    ? Math.min(100, Math.max(0, ((stats.sequence_points - stage.points) / (nextStage.points - stage.points)) * 100))
    : 100;
  const today = todayInBrazil();
  const readDays = useMemo(() => new Set(stats.week_read_days), [stats.week_read_days]);
  const week = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = dateKeyOffset(today, index - 6);
    return { date, label: weekday(date), isToday: date === today, completed: readDays.has(date) };
  }), [today, readDays]);

  if (query.isError) {
    return (
      <section className={compact ? "mb-8 rounded-3xl border border-border bg-card p-5 sm:p-6" : "mx-auto max-w-5xl px-4 py-8 pb-28 sm:px-6"}>
        <div className="rounded-2xl border border-destructive/30 bg-card p-6 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-primary" aria-hidden />
          <h2 className="mt-3 font-bold">Fagulha está tirando uma soneca</h2>
          <p className="mt-2 text-sm text-muted-foreground">Não foi possível carregar a sequência agora. Tente novamente.</p>
          <button type="button" onClick={() => void query.refetch()} disabled={query.isFetching}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60">
            <RefreshCw className={`h-4 w-4 ${query.isFetching ? "animate-spin" : ""}`} aria-hidden />
            Tentar novamente
          </button>
        </div>
      </section>
    );
  }

  if (compact) {
    return (
      <section className="relative mb-8 overflow-hidden rounded-3xl border border-violet-400/20 bg-gradient-to-br from-[#201530] via-card to-[#101d20] p-4 shadow-lg shadow-violet-950/10 sm:p-6">
        <div aria-hidden className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-violet-500/15 blur-3xl" />
        <div className="relative flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
          <div className="relative mx-auto w-36 shrink-0 sm:w-44">
            {factionTheme ? (
              <div
                aria-hidden
                className="pointer-events-none absolute inset-5 rounded-full blur-2xl"
                style={{
                  backgroundColor: `${factionTheme.accent_color}50`,
                  boxShadow: factionTheme.isChampion ? `0 0 34px ${factionTheme.accent_color}80` : `0 0 18px ${factionTheme.accent_color}45`,
                }}
              />
            ) : null}
            <div className="relative">
              <DragonMascot stage={stageIndex} happy={stats.read_today} factionColor={factionTheme?.accent_color} skinId={skin?.id ?? null} />
            </div>
            {factionTheme?.isChampion ? (
              <span className="absolute -right-1 top-1 inline-flex items-center gap-1 rounded-full border border-amber-300/30 bg-amber-400/15 px-2 py-1 text-[9px] font-black text-amber-200 shadow-lg">
                <Crown className="h-3 w-3" aria-hidden /> Campeão
              </span>
            ) : null}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/25 bg-orange-400/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-orange-300">
                <Flame className="h-3.5 w-3.5" aria-hidden /> Dragãozinho da Sequência
              </span>
              {stats.read_today ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/10 px-2 py-1 text-[10px] font-semibold text-emerald-300">
                  <Check className="h-3 w-3" aria-hidden /> Alimentado hoje
                </span>
              ) : null}
              {factionTheme ? (
                <span className="inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-semibold" style={{ borderColor: `${factionTheme.accent_color}55`, color: factionTheme.accent_color }}>
                  <Shield className="h-3 w-3" aria-hidden /> {factionTheme.name}
                </span>
              ) : null}
            </div>
            <h2 className="mt-3 text-2xl font-black sm:text-3xl">Cuide do seu <span className="text-gradient-eternal">Fagulha</span></h2>
            <p className="mt-1 text-sm text-muted-foreground">{query.isLoading ? "Contando os dias da sua jornada…" : stage.subtitle}</p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <MiniStat icon={<Flame className="h-4 w-4 text-orange-300" />} value={stats.current_streak} label="dias seguidos" />
              <MiniStat icon={<Sparkles className="h-4 w-4 text-violet-300" />} value={stats.sequence_points.toLocaleString("pt-BR")} label="pontos" />
              <MiniStat icon={<Trophy className="h-4 w-4 text-amber-300" />} value={stats.best_streak} label="melhor sequência" />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Link to={stats.read_today ? "/sequencia" : "/explorar"}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition hover:brightness-110">
                {stats.read_today ? "Ver evolução" : "Ler para ganhar pontos"} <ChevronRight className="h-4 w-4" aria-hidden />
              </Link>
              <p className="text-xs text-muted-foreground">10 pontos por dia com um capítulo concluído</p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <main className="mx-auto w-full max-w-5xl min-w-0 px-4 py-6 pb-28 sm:px-6 sm:py-9">
      <section className="relative mb-6 overflow-hidden rounded-3xl border border-violet-400/20 bg-gradient-to-br from-[#21152e] via-[#171020] to-[#0c171b] p-5 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-12 -top-12 h-72 w-72 rounded-full bg-violet-500/15 blur-3xl" />
        <div className="relative grid min-w-0 items-center gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] sm:gap-8">
          <div className="relative mx-auto w-56 max-w-full sm:w-full sm:max-w-[340px]">
            {factionTheme ? (
              <div
                aria-hidden
                className="pointer-events-none absolute inset-6 rounded-full blur-3xl"
                style={{
                  backgroundColor: `${factionTheme.accent_color}45`,
                  boxShadow: factionTheme.isChampion ? `0 0 46px ${factionTheme.accent_color}85` : `0 0 24px ${factionTheme.accent_color}45`,
                }}
              />
            ) : null}
            <div className="relative">
              <DragonMascot stage={stageIndex} happy={stats.read_today} factionColor={factionTheme?.accent_color} skinId={skin?.id ?? null} />
            </div>
            {factionTheme?.isChampion ? (
              <span className="absolute right-0 top-3 inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/15 px-3 py-1.5 text-xs font-black text-amber-200 shadow-lg">
                <Crown className="h-3.5 w-3.5" aria-hidden /> Aura de campeão
              </span>
            ) : null}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-orange-400/25 bg-orange-400/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-orange-300">
                <Flame className="h-4 w-4" aria-hidden /> Seu companheiro de leitura
              </span>
              {factionTheme ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold" style={{ borderColor: `${factionTheme.accent_color}55`, color: factionTheme.accent_color }}>
                  <Shield className="h-3.5 w-3.5" aria-hidden /> {factionTheme.name}
                </span>
              ) : null}
            </div>
            <h1 className="mt-4 text-3xl font-black leading-tight sm:text-4xl">Fagulha, o <span className="text-gradient-eternal">Dragãozinho</span></h1>
            <p className={`mt-2 font-semibold ${stage.color}`}>{stage.title} · Estágio {stageIndex + 1} de {stages.length}</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{stage.subtitle}</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <BigStat label="Sequência atual" value={stats.current_streak} suffix={stats.current_streak === 1 ? "dia" : "dias"} icon={<Flame className="h-5 w-5 text-orange-300" />} />
              <BigStat label="Melhor sequência" value={stats.best_streak} suffix={stats.best_streak === 1 ? "dia" : "dias"} icon={<Trophy className="h-5 w-5 text-amber-300" />} />
              <BigStat label="Pontos do dragão" value={stats.sequence_points.toLocaleString("pt-BR")} suffix="pontos" icon={<Sparkles className="h-5 w-5 text-violet-300" />} />
              <BigStat label="Dias de leitura" value={stats.active_days.toLocaleString("pt-BR")} suffix="dias registrados" icon={<CalendarCheck className="h-5 w-5 text-emerald-300" />} />
            </div>
            {stats.read_today ? (
              <div className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-400/20 bg-emerald-400/5 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300"><Heart className="h-5 w-5" aria-hidden /></span>
                <div>
                  <p className="font-semibold text-emerald-200">Fagulha já ganhou os pontos de hoje!</p>
                  <p className="mt-1 text-sm text-muted-foreground">Sua chama está segura por hoje. Volte amanhã para manter a sequência.</p>
                </div>
              </div>
            ) : (
              <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-orange-400/20 bg-orange-400/5 p-4 sm:flex-row sm:items-center">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-400/10 text-orange-300"><BookOpen className="h-5 w-5" aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">Fagulha está esperando sua leitura</p>
                  <p className="mt-1 text-sm text-muted-foreground">Conclua um capítulo hoje para ganhar 10 pontos e manter a chama acesa.</p>
                </div>
                <Link to="/explorar" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">
                  <BookOpen className="h-4 w-4" aria-hidden /> Encontrar um capítulo
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="mb-6 rounded-3xl border border-border bg-card p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Sua constância</p>
            <h2 className="mt-1 text-xl font-bold">Últimos 7 dias</h2>
          </div>
          <span className="text-xs text-muted-foreground">Horário de Brasília</span>
        </div>
        <div className="grid grid-cols-7 gap-1.5 sm:gap-3">
          {week.map((day) => (
            <div key={day.date} className={`flex min-w-0 flex-col items-center gap-2 rounded-xl border p-2 sm:rounded-2xl sm:p-3 ${day.isToday ? "border-primary/50 bg-primary/5" : "border-border bg-background/40"}`}>
              <span className="text-[10px] font-semibold uppercase text-muted-foreground sm:text-xs">{day.label}</span>
              <span className={`flex h-8 w-8 items-center justify-center rounded-full sm:h-10 sm:w-10 ${day.completed ? "bg-emerald-400/15 text-emerald-300" : "bg-secondary/60 text-muted-foreground"}`}>
                {day.completed ? <Check className="h-4 w-4 sm:h-5 sm:w-5" aria-label="Leitura concluída" /> : <span className="text-xs">—</span>}
              </span>
              <span className="text-[9px] text-muted-foreground sm:text-[11px]">{day.isToday ? "Hoje" : day.date.slice(8, 10) + "/" + day.date.slice(5, 7)}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-border bg-card p-4 sm:p-6">
        <div className="mb-5">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Evolução</p>
          <h2 className="mt-1 text-xl font-bold">Cresça junto com Fagulha</h2>
          <p className="mt-1 text-sm text-muted-foreground">Cada dia com um capítulo concluído vale 10 pontos. Ler mais capítulos no mesmo dia não duplica os pontos da sequência.</p>
        </div>
        <div className="mb-6 rounded-2xl border border-primary/20 bg-primary/5 p-4">
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className={`font-bold ${stage.color}`}>{stage.title}</span>
            {nextStage ? <span className="text-xs text-muted-foreground">{stats.sequence_points} / {nextStage.points} pts</span> : <span className="text-xs font-semibold text-emerald-300">Estágio máximo!</span>}
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-400 to-emerald-300 transition-all duration-700" style={{ width: `${progressToNext}%` }} />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {nextStage ? `Faltam ${Math.max(0, nextStage.points - stats.sequence_points)} pontos para ${nextStage.title.toLocaleLowerCase()}.` : "Você já desbloqueou todas as evoluções disponíveis."}
          </p>
        </div>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {stages.map((item, index) => {
            const unlocked = stats.sequence_points >= item.points;
            const isCurrent = index === stageIndex;
            return (
              <li key={item.title} className={`flex min-w-0 items-start gap-3 rounded-2xl border p-3 ${isCurrent ? "border-primary/40 bg-primary/5" : "border-border bg-background/30"}`}>
                <DragonMini stage={index} unlocked={unlocked} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className={`text-sm font-bold ${unlocked ? item.color : "text-muted-foreground"}`}>{item.title}</p>
                    {isCurrent ? <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[9px] font-bold text-primary">ATUAL</span> : null}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{item.points.toLocaleString("pt-BR")} pontos</p>
                  {unlocked ? <p className="mt-1 text-[11px] text-emerald-300">Desbloqueado</p> : <p className="mt-1 text-[11px] text-muted-foreground">Ainda não desbloqueado</p>}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <p className="mt-5 text-center text-xs leading-relaxed text-muted-foreground">
        Os pontos já conquistados ficam com você mesmo quando a sequência diária recomeça. O que mantém a chama acesa é concluir ao menos um capítulo a cada dia.
      </p>
    </main>
  );
}

function MiniStat({ icon, value, label }: { icon: React.ReactNode; value: string | number; label: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-border/70 bg-background/45 p-2.5 sm:p-3">
      <span className="flex items-center gap-1.5">{icon}<span className="truncate text-sm font-black tabular-nums">{value}</span></span>
      <p className="mt-1 truncate text-[10px] leading-tight text-muted-foreground sm:text-xs">{label}</p>
    </div>
  );
}

function BigStat({ label, value, suffix, icon }: { label: string; value: number | string; suffix: string; icon: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-2xl border border-border bg-background/40 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs text-muted-foreground">{label}</p>
        {icon}
      </div>
      <p className="mt-2 truncate text-2xl font-black tabular-nums">{value}</p>
      <p className="text-[10px] text-muted-foreground">{suffix}</p>
    </div>
  );
}

function DragonMini({ stage, unlocked }: { stage: number; unlocked: boolean }) {
  return (
    <div className={`flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl ${unlocked ? "bg-violet-400/10" : "bg-secondary/50 grayscale opacity-50"}`}>
      <DragonMascot stage={stage} happy={unlocked} />
    </div>
  );
}

export function DragonMascot({ stage, happy, factionColor, skinId = null }: { stage: number; happy: boolean; factionColor?: string | undefined; skinId?: PremiumSkinId | null }) {
  const svgId = useId().replace(/:/g, "");
  const { ref, pausedClass } = useVisibleAnim<SVGSVGElement>();
  const palette = [
    { body: "#a78bfa", light: "#ddd6fe", deep: "#6d28d9", wing: "#c4b5fd", glow: "#a78bfa" },
    { body: "#6ee7b7", light: "#d1fae5", deep: "#047857", wing: "#a7f3d0", glow: "#34d399" },
    { body: "#67e8f9", light: "#cffafe", deep: "#0e7490", wing: "#a5f3fc", glow: "#22d3ee" },
    { body: "#7dd3fc", light: "#e0f2fe", deep: "#0369a1", wing: "#bae6fd", glow: "#38bdf8" },
    { body: "#a78bfa", light: "#ede9fe", deep: "#6d28d9", wing: "#ddd6fe", glow: "#8b5cf6" },
    { body: "#fbbf24", light: "#fef3c7", deep: "#b45309", wing: "#fde68a", glow: "#f59e0b" },
    { body: "#f0abfc", light: "#fae8ff", deep: "#a21caf", wing: "#f5d0fe", glow: "#e879f9" },
  ];
  const skin = PREMIUM_SKINS.find((item) => item.id === skinId);
  const colors = skin?.palette ?? palette[Math.min(Math.max(stage, 0), palette.length - 1)]!;
  const body = skin ? colors.body : factionColor || colors.body;
  const glow = skin ? colors.glow : factionColor || colors.glow;
  const bodyGradient = "url(#" + svgId + "-body)";
  const wingGradient = "url(#" + svgId + "-wing)";
  const bellyGradient = "url(#" + svgId + "-belly)";
  const glowGradient = "url(#" + svgId + "-aura)";

  return (
    <svg
      viewBox="0 0 320 280"
      role="img"
      aria-label={(skin?.name ?? "Fagulha, mascote da sequência") + ", estágio " + (stage + 1)}
      data-premium-skin={skin?.id}
      ref={ref}
      className={"dragon-float h-auto w-full overflow-visible " + pausedClass}
    >
      <defs>
        <linearGradient id={svgId + "-body"} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={skin ? colors.light : factionColor || colors.light} />
          <stop offset="48%" stopColor={body} />
          <stop offset="100%" stopColor={colors.deep} />
        </linearGradient>
        <linearGradient id={svgId + "-wing"} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={colors.light} />
          <stop offset="100%" stopColor={skin ? colors.wing : factionColor || colors.wing} />
        </linearGradient>
        <linearGradient id={svgId + "-belly"} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#fff7ed" />
          <stop offset="100%" stopColor={colors.light} />
        </linearGradient>
        <radialGradient id={svgId + "-aura"}>
          <stop offset="0%" stopColor={glow} stopOpacity=".30" />
          <stop offset="70%" stopColor={glow} stopOpacity=".10" />
          <stop offset="100%" stopColor={glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={svgId + "-horn"} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff7ed" />
          <stop offset="100%" stopColor={colors.wing} />
        </linearGradient>
        <filter id={svgId + "-shadow"} x="-40%" y="-40%" width="180%" height="190%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>

      {/* Aura and soft ground shadow */}
      <ellipse cx="160" cy="250" rx="78" ry="12" fill="#020617" opacity=".24" filter={"url(#" + svgId + "-shadow)"} />
      <circle cx="160" cy="135" r="116" fill={glowGradient} />
      {skin ? <SkinOrnament skinId={skin.id} color={glow} /> : null}
      {skin && factionColor ? <ellipse cx="160" cy="243" rx="90" ry="16" fill="none" stroke={factionColor} strokeWidth="2" strokeDasharray="3 7" opacity=".85" /> : null}
      {stage >= 4 ? (
        <g fill="none" stroke={glow} opacity=".62">
          <circle cx="160" cy="132" r="105" strokeWidth="1.5" strokeDasharray="2 9" />
          <path d="M160 18v12 M160 234v12 M42 132h12 M266 132h12" strokeWidth="2" strokeLinecap="round" />
        </g>
      ) : null}

      {/* Tail behind the body */}
      <path className="dragon-tail" d="M202 198 C245 218 267 198 255 174 C250 164 238 166 236 177 C245 180 244 190 232 191 C221 192 211 183 204 176"
        fill="none" stroke={colors.deep} strokeWidth="19" strokeLinecap="round" />
      <path d="M250 171 L270 159 L265 184Z" fill={body} stroke={colors.deep} strokeWidth="3" strokeLinejoin="round" />

      {/* Wings */}
      <path d="M113 135 C79 91 45 91 38 119 C31 147 53 174 91 177 C72 158 72 141 59 128 C82 134 94 151 105 171Z"
        fill={wingGradient} stroke={colors.deep} strokeWidth="4" strokeLinejoin="round" className="dragon-wing" />
      <path d="M207 135 C241 91 275 91 282 119 C289 147 267 174 229 177 C248 158 248 141 261 128 C238 134 226 151 215 171Z"
        fill={wingGradient} stroke={colors.deep} strokeWidth="4" strokeLinejoin="round" className="dragon-wing" />
      <path d="M54 121 Q75 125 91 157 M266 121 Q245 125 229 157"
        fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" />

      {/* Little feet */}
      <ellipse cx="126" cy="224" rx="25" ry="15" fill={body} stroke={colors.deep} strokeWidth="3" />
      <ellipse cx="194" cy="224" rx="25" ry="15" fill={body} stroke={colors.deep} strokeWidth="3" />
      <path d="M113 225l7 5 7-5 M181 225l7 5 7-5" fill="none" stroke={colors.light} strokeWidth="3" strokeLinecap="round" />

      {/* Body and belly */}
      <ellipse className="dragon-body" cx="160" cy="183" rx="65" ry="65" fill={bodyGradient} stroke={colors.deep} strokeWidth="4" />
      {skin?.id === "royal" ? <path d="M105 154Q117 184 123 215L100 222Q86 185 105 154M215 154Q203 184 197 215L220 222Q234 185 215 154" fill="#60458b" stroke="#e2c48d" strokeWidth="2" /> : null}
      <ellipse cx="160" cy="195" rx="38" ry="43" fill={bellyGradient} />
      <path d="M137 174 Q160 165 183 174 M129 190 Q160 181 191 190 M130 207 Q160 199 190 207 M139 222 Q160 216 181 222"
        fill="none" stroke={colors.deep} strokeOpacity=".20" strokeWidth="3" strokeLinecap="round" />

      {/* Head silhouette, cheek tufts and horns */}
      <path className="dragon-head" d="M111 91 C103 64 119 37 148 30 C179 22 207 43 211 72 C224 88 218 119 198 132 C178 146 137 139 119 120Z"
        fill={bodyGradient} stroke={colors.deep} strokeWidth="4" />
      <path d="M119 54 L106 25 Q130 29 140 47 M187 45 L207 21 Q214 43 202 61"
        fill={"url(#" + svgId + "-horn)"} stroke={colors.deep} strokeWidth="3" strokeLinejoin="round" />
      <path d="M111 106 Q91 112 101 128 Q114 131 124 119 M209 106 Q229 112 219 128 Q206 131 196 119"
        fill={body} stroke={colors.deep} strokeWidth="3" strokeLinejoin="round" />

      {/* Stage evolution: crest, horns and celestial crown */}
      {stage >= 2 ? (
        <path d="M139 37 L145 17 L158 34 L171 12 L179 38 L192 25 L193 49"
          fill={body} stroke={colors.deep} strokeWidth="3" strokeLinejoin="round" />
      ) : null}
      {stage >= 5 ? (
        <g>
          <path d="M126 37 L137 12 L151 31 L164 7 L178 31 L193 13 L202 42"
            fill="none" stroke="#fde68a" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="164" cy="9" r="5" fill="#fff7ad" stroke="#d97706" strokeWidth="2" />
        </g>
      ) : null}
      {stage >= 6 ? (
        <g fill="none" stroke="#f5d0fe" strokeWidth="2.5" opacity=".95">
          <path d="M160 0v-10 M113 20l-8-8 M207 20l8-8" strokeLinecap="round" />
          <circle cx="160" cy="0" r="31" strokeDasharray="2 7" />
        </g>
      ) : null}

      {/* Face */}
      <ellipse cx="139" cy="88" rx="13" ry="17" fill="#fff" />
      <ellipse cx="181" cy="88" rx="13" ry="17" fill="#fff" />
      <ellipse cx={happy ? 141 : 140} cy="91" rx="6" ry={happy ? 9 : 7} fill="#172554" />
      <ellipse cx="181" cy="91" rx="6" ry={happy ? 9 : 7} fill="#172554" />
      <circle cx="143" cy="84" r="3.2" fill="#fff" />
      <circle cx="184" cy="84" r="3.2" fill="#fff" />
      <ellipse cx="119" cy="111" rx="11" ry="6" fill="#fb7185" opacity=".48" />
      <ellipse cx="201" cy="111" rx="11" ry="6" fill="#fb7185" opacity=".48" />
      <ellipse cx="160" cy="112" rx="28" ry="19" fill={colors.light} opacity=".92" />
      <ellipse cx="160" cy="105" rx="4" ry="3" fill={colors.deep} opacity=".7" />
      <path d={happy ? "M146 116 Q160 132 174 116" : "M147 120 Q160 125 173 120"}
        fill="none" stroke={colors.deep} strokeWidth="3.5" strokeLinecap="round" />

      {/* Tiny chest flame */}
      <path className="dragon-heartflame" d="M160 150 C143 169 154 181 160 181 C176 178 178 163 165 151 C166 160 159 161 160 150Z"
        fill="#fb923c" stroke="#c2410c" strokeWidth="2" />
      <path d="M160 163 C154 171 158 176 161 176 C167 172 165 167 160 163Z" fill="#fef3c7" />
      {skin?.id === "arcana" ? <g fill="none" stroke={colors.deep} strokeWidth="2" opacity=".7"><path d="M144 192l5 7-5 7-5-7ZM176 192l5 7-5 7-5-7ZM153 215h14M157 211v8M163 211v8" /></g> : null}

      {/* Floating sparks */}
      <g fill={glow}>
        <path d="M48 61 L53 73 L65 78 L53 83 L48 95 L43 83 L31 78 L43 73Z" opacity=".9" />
        <path d="M270 62 L274 71 L283 75 L274 79 L270 88 L266 79 L257 75 L266 71Z" opacity=".9" />
        {stage >= 3 ? <path d="M82 190 L85 197 L92 200 L85 203 L82 210 L79 203 L72 200 L79 197Z" /> : null}
        {stage >= 4 ? <circle cx="238" cy="45" r="3" /> : null}
      </g>
      <circle cx="91" cy="42" r="3" fill="#fff" opacity=".85" />
      <circle cx="230" cy="144" r="2.5" fill="#fff" opacity=".8" />
    </svg>
  );
}

function SkinOrnament({ skinId, color }: { skinId: PremiumSkinId; color: string }) {
  if (skinId === "celestial") return <g className="premium-skin-orbit" fill="none" stroke={color} strokeWidth="1.5" opacity=".8"><circle cx="160" cy="132" r="116" strokeDasharray="1 16" /><path d="M65 54l4 9 9 4-9 4-4 9-4-9-9-4 9-4ZM255 184l4 9 9 4-9 4-4 9-4-9-9-4 9-4Z" /></g>;
  if (skinId === "sunshine") return <g className="premium-skin-shine" fill="none" stroke="#ffdc89" strokeWidth="2.5"><ellipse cx="160" cy="42" rx="69" ry="25" /><path d="M160 4V-5M87 27l-9-5M233 27l9-5M82 54l-10 3M238 54l10 3" strokeLinecap="round" /></g>;
  if (skinId === "eclipse") return <path className="premium-skin-shine" d="M249 54A95 95 0 0 1 262 194A81 81 0 0 0 249 54Z" fill={color} opacity=".7" />;
  if (skinId === "arcana") return <g className="premium-skin-orbit" fill="none" stroke={color} strokeWidth="1.4" opacity=".7"><path d="M160 12L280 132 160 252 40 132ZM160 28L264 132 160 236 56 132Z" /><circle cx="160" cy="132" r="116" strokeDasharray="6 22" /></g>;
  return <g fill="none" stroke="#e2c48d" strokeWidth="1.8" opacity=".8"><path d="M76 53C42 91 46 169 83 205M244 53C278 91 274 169 237 205M64 79l-10-7M56 105l-11-2M58 135l-12 2M66 164l-10 5M256 79l10-7M264 105l11-2M262 135l12 2M254 164l10 5" strokeLinecap="round" /></g>;
}
