import { Check, ChevronRight, Coins, Lock, Sparkles, Star } from "lucide-react";
import type { CSSProperties } from "react";
import { AchievementEmblem, AchievementRarity } from "@/components/AchievementEmblem";
import { achievementProgress, achievementTier } from "@/lib/achievement-art";
import type { Achievement } from "@/routes/_authenticated/conquistas";

export function RewardChips({ achievement: a }: { achievement: Achievement }) {
  if (a.is_secret && !a.unlocked_at) return null;
  return <div className="flex flex-wrap gap-1.5">
    {a.xp_reward > 0 && <span className="inline-flex items-center gap-1 rounded-lg border border-primary/15 bg-primary/5 px-2 py-1 text-xs text-primary"><Sparkles className="h-3.5 w-3.5" aria-hidden/>+{a.xp_reward.toLocaleString("pt-BR")} XP</span>}
    {a.coin_reward > 0 && <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/15 bg-amber-400/5 px-2 py-1 text-xs text-amber-300"><Coins className="h-3.5 w-3.5" aria-hidden/>+{a.coin_reward.toLocaleString("pt-BR")} Coins</span>}
    {a.title_reward && <span className="break-words rounded-lg bg-secondary px-2 py-1 text-xs">Título: {a.title_reward}</span>}
    {a.cosmetic_name && <span className="break-words rounded-lg bg-secondary px-2 py-1 text-xs">Cosmético: {a.cosmetic_name}</span>}
    {a.extra_reward && <span className="break-words rounded-lg bg-secondary px-2 py-1 text-xs">{a.extra_reward}</span>}
  </div>;
}
export function AchievementCard({ achievement: a, onInspect, categoryLabel }: { achievement: Achievement; onInspect: () => void; categoryLabel: string }) {
  const done = !!a.unlocked_at;
  const hidden = a.is_secret && !done;
  const tier = achievementTier(a.rarity, hidden);
  const pct = achievementProgress(a.goal, a.progress, done, hidden);
  return <article data-achievement-card data-rarity={tier.key} data-unlocked={done ? "true" : "false"}
    className="achievement-relic-card group relative flex min-w-0 flex-col overflow-hidden rounded-[1.35rem] border p-3.5 sm:p-5"
    style={{ "--achievement-tone": tier.color, "--achievement-dark": tier.dark } as CSSProperties}>
    <div className="flex items-start gap-3">
      <AchievementEmblem rarity={a.rarity} icon={a.icon} locked={!done} hidden={hidden}/>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5"><AchievementRarity rarity={a.rarity} hidden={hidden}/>{a.featured && done && <Star className="h-4 w-4 fill-amber-300/20 text-amber-300" aria-label="Em destaque no perfil"/>}</div>
        <h2 className="mt-2 break-words text-base font-black leading-snug sm:text-lg">{a.name}</h2>
        <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{categoryLabel}</p>
      </div>
    </div>
    <p className="mt-3 break-words text-sm leading-relaxed text-muted-foreground">{a.description}</p>
    {hidden ? <div className="mt-3 rounded-xl border border-border/70 bg-background/40 p-3">
      <p className="flex items-center gap-2 text-xs font-semibold"><Lock className="h-3.5 w-3.5 shrink-0"/> Identidade oculta</p>
      {a.hint && <p className="mt-1 break-words text-xs text-muted-foreground">{a.hint}</p>}
    </div> : <>
      <div className="mt-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs"><span className={done ? "inline-flex items-center gap-1 font-semibold text-emerald-300" : "font-semibold text-muted-foreground"}>{done ? <><Check className="h-3.5 w-3.5" aria-hidden/> Missão concluída</> : a.goal > 0 ? `${Math.max(0, Math.min(a.progress, a.goal)).toLocaleString("pt-BR")} / ${a.goal.toLocaleString("pt-BR")}` : "Em andamento"}</span><strong className="tabular-nums" style={{ color: tier.color }}>{pct}%</strong></div>
        <div role="progressbar" aria-label={`Progresso de ${a.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className="h-2 overflow-hidden rounded-full bg-background/80"><div className="h-full rounded-full" style={{ width: pct + "%", background: `linear-gradient(90deg, ${tier.metal}, ${tier.color})` }}/></div>
        {!done && a.goal > a.progress && <p className="mt-2 text-xs text-muted-foreground">Faltam {a.goal - a.progress} para concluir.</p>}
        {done && a.unlock_text && <p className="mt-2 break-words text-xs italic text-muted-foreground">{a.unlock_text}</p>}
      </div>
      <div className="mt-3"><RewardChips achievement={a}/></div>
    </>}
    <div className="mt-auto pt-4">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
        <span className="min-w-0 text-[11px] text-muted-foreground">{hidden ? "Recompensas ocultas" : a.owners_pct > 0 ? a.owners_pct.toLocaleString("pt-BR") + "% dos leitores" : "Raridade em descoberta"}</span>
        <button type="button" onClick={onInspect} aria-label={"Ver detalhes de " + a.name} className="inline-flex min-h-11 items-center justify-center gap-1 rounded-xl border border-border/70 bg-background/40 px-3 text-xs font-semibold hover:bg-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">Detalhes <ChevronRight className="h-4 w-4" aria-hidden/></button>
      </div>
    </div>
  </article>;
}
