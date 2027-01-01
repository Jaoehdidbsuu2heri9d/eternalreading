import "./pulse/reveal.css";
import { Gift } from "./creator/Gift";
import type { Letter } from "./creator/powers";
import type { Encounter } from "./divinity/data";
import { EncounterDialog } from "./divinity/EncounterDialog";
import { ReadingDropDialog, type ReadingDrop } from "./ReadingDropDialog";
import { awakening } from "@/lib/awakenings";
import { omens, type Omen } from "@/lib/reading-drops";
import { PactNotice, type PactSign } from "./DivinePacts";
import { SystemOmen } from "./SystemOmen";
import { EternalSystem } from "./EternalSystem";
import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Sparkles, X } from "lucide-react";
import { AchievementEmblem, AchievementRarity } from "@/components/AchievementEmblem";
import { achievementTier } from "@/lib/achievement-art";
import { usePerformance } from "@/components/PerformanceProvider";

import { supabase } from "@/integrations/supabase/client";
import type { Profile } from "@/lib/types";

type Unlocked = { is_secret?: boolean; slug: string; id: string; name: string; icon: string | null; unlocked_at: string | null; rarity: string; xp_reward: number; coin_reward: number; cosmetic_name: string | null; unlock_text: string | null };

/** Um evento de desbloqueio real do banco, nunca calculado ou concedido pelo cliente. */
export function AchievementUnlockToast({ userId, profile }: { userId?: string | undefined; profile?: Profile | null | undefined }) {
  const enabled = (profile as (Profile & { achievement_animations?: boolean }) | null | undefined)?.achievement_animations !== false;
  return userId ? <UnlockListener key={userId+String(enabled)} userId={userId} enabled={enabled} /> : null;
}

function UnlockListener({ userId, enabled }: { userId: string; enabled: boolean }) {
  const qc = useQueryClient();
  const { mode, reducedMotion } = usePerformance();
  const [queue, setQueue] = useState<(string | ReadingDrop | { omen: Omen } | { pact: PactSign } | { creator: Letter } | { encounter: Encounter } | { mission: Unlocked })[]>([]);
  const notice = queue[0];
  const close = useCallback(() => setQueue(q => q[0] === notice ? q.slice(1) : q), [notice]);
  const shown = notice && typeof notice !== "string" && "mission" in notice ? notice.mission : null;
  const handled = useRef(new Set<string>());

  useEffect(() => {
    let active = true;
    const announce = (code: string) => {
      if (!active || !enabled || !awakening(code) || handled.current.has(code)) return;
      handled.current.add(code);
      void qc.invalidateQueries({ queryKey: ["eternal-system", userId] });
      setQueue((pending) => [...pending, code]);
    };
    const confirmed = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (detail?.userId !== userId) return;
      if (detail.drop?.id && detail.drop.items?.length) {
        if (!enabled || handled.current.has(detail.drop.id)) return;
        handled.current.add(detail.drop.id);
        setQueue((pending) => [...pending, detail.drop]);
      } else if (enabled && typeof detail.omen === "string" && Object.hasOwn(omens, detail.omen)) {
        const key = "omen:" + detail.omen;
        if (handled.current.has(key)) return;
        handled.current.add(key);
        setQueue((pending) => [...pending, { omen: detail.omen }]);
      } else if (enabled && detail.pact?.work && Number.isInteger(detail.pact.patron) && detail.pact.patron >= 1 && detail.pact.patron <= 6) {
        const key = "pact:" + detail.pact.patron + ":" + detail.pact.slot;
        if (handled.current.has(key)) return;
        handled.current.add(key);
        setQueue(pending => [...pending, { pact: detail.pact }]);
      } else if (enabled && detail.creator?.id) {
        const key = "creator:" + detail.creator.id;
        if (handled.current.has(key)) return;
        handled.current.add(key);
        setQueue(pending => [...pending, { creator: detail.creator }]);
      } else if (enabled && detail.encounter) {
        const { kind, id } = detail.encounter;
        const key = "divinity:" + kind + ":" + id;
        if (!["choose", "pledge", "ascend", "mission", "pet", "authority"].includes(kind) ||
            !Number.isInteger(id) || id < 1 || id > 5 || handled.current.has(key)) return;
        handled.current.add(key);
        setQueue(pending => [...pending, { encounter: detail.encounter }]);
      } else announce(detail.code);
    };
    window.addEventListener("eternal:awakening", confirmed);
    const channel = supabase.channel(`achievement-unlock-${userId}`).on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "user_achievements", filter: `user_id=eq.${userId}` },
      async (payload) => {
        const id = (payload.new as { achievement_id?: string }).achievement_id;
        if (!id || handled.current.has(id)) return;
        handled.current.add(id);
        await Promise.all([
          qc.invalidateQueries({ queryKey: ["achievements", userId] }),
          qc.invalidateQueries({ queryKey: ["system-pacts", userId] }),
          qc.invalidateQueries({ queryKey: ["achievement-reward-totals", userId] }),
          qc.invalidateQueries({ queryKey: ["profile-achievements"] }),
          qc.invalidateQueries({ queryKey: ["notifications"] }),
          qc.invalidateQueries({ queryKey: ["profile"] }),
        ]);
        if (!enabled) return;
        const { data, error } = await supabase.rpc("my_achievements");
        if (error) return;
        const item = (data as Unlocked[] | null)?.find((a) => a.id === id);
        if (active && item?.unlocked_at) {
          if (awakening(item.slug)) announce(item.slug);
          else setQueue(q => [...q, { mission: item }]);
        }
      },
    ).subscribe();

    return () => {
      active = false;
      window.removeEventListener("eternal:awakening", confirmed);
      void supabase.removeChannel(channel);
    };
  }, [userId, enabled, qc]);

  useEffect(() => {
    if (!shown) return;
    const timeout = window.setTimeout(close, 6500);
    return () => window.clearTimeout(timeout);
  }, [shown,close]);

  useEffect(() => {
    if (!notice || typeof notice === "string" || !("omen" in notice)) return;
    const timer = window.setTimeout(close, 8000);
    return () => window.clearTimeout(timer);
  }, [notice,close]);

  if (enabled && notice) {
    if (typeof notice === "string")
      return <EternalSystem key={userId+notice} userId={userId} notice={notice} close={close} />;
    if ("creator" in notice)
      return <Gift key={notice.creator.id} letter={notice.creator} close={close} />;
    if ("encounter" in notice)
      return <EncounterDialog key={notice.encounter.kind + notice.encounter.id} event={notice.encounter} close={close} />;
    if ("omen" in notice)
      return <SystemOmen key={notice.omen} code={notice.omen} close={close} />;
    if ("pact" in notice)
      return <PactNotice key={notice.pact.work+notice.pact.slot} uid={userId} sign={notice.pact} close={close} />;
    if ("items" in notice) return <ReadingDropDialog key={notice.id} uid={userId} drop={notice} close={close} />;
  }
  if (!shown || !enabled) return null;
  const tier = achievementTier(shown.rarity,shown.is_secret);
  const animate = !reducedMotion && mode !== "light";
  return (
    <aside key={shown.id} role="status" aria-live="polite" aria-label="Missão concluída"
      className={`achievement-unlock-toast fixed inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[80] mx-auto max-w-sm overflow-hidden rounded-2xl border bg-background p-4 shadow-2xl xl:inset-x-auto xl:bottom-5 xl:right-5 ${animate ? "pulse-prism pulse-burst" + (tier.rank>=4?" pulse-rare":"") : ""}`} style={{ borderColor: tier.color + "88", backgroundImage: "linear-gradient(140deg," + tier.dark + ",transparent 80%)" }}>
      <div className="flex items-start gap-3">
        <AchievementEmblem rarity={shown.rarity} icon={shown.icon} size="md" celebrate={animate}/>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary"><Sparkles className="h-4 w-4" />{shown.is_secret?"Sistema · Missão secreta concluída":"Sistema · Missão concluída"}</p>
          <div className="mt-2"><AchievementRarity rarity={shown.rarity}/></div>
          <h3 className="mt-2 break-words text-lg font-black">{shown.name}</h3>
          <p className="text-xs text-muted-foreground">{shown.unlock_text || "Aion registrou seu feito."}</p>
          <p className="mt-2 text-xs font-semibold text-primary">+{shown.xp_reward.toLocaleString("pt-BR")} XP · +{shown.coin_reward.toLocaleString("pt-BR")} Eternal Coins{shown.cosmetic_name ? ` · Novo item: ${shown.cosmetic_name}` : ""}</p>
        </div>
        <button type="button" aria-label="Fechar notificação" onClick={close} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-secondary"><X className="h-4 w-4" /></button>
      </div>
    </aside>
  );
}
