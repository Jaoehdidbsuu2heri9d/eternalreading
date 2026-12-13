import { Crown, Gem, Sun } from "lucide-react";
import type { PremiumIdentity } from "@/lib/premium/identity";
import { PLAN_LABEL, type PlanTier } from "@/lib/types";

export function PremiumPlanBadge({ plan, compact = false }: { plan: PlanTier; compact?: boolean }) {
  if (plan === "free") return null;
  const sunshine = plan === "eternal_sunshine";
  const Icon = sunshine ? Sun : Gem;
  return <span title={PLAN_LABEL[plan]} className={`inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-semibold leading-tight ${sunshine ? "border-amber-300/30 bg-amber-400/10 text-amber-200" : "border-violet-300/30 bg-violet-400/10 text-violet-200"}`}>
    <Icon className="h-3 w-3 shrink-0" aria-hidden /><span className={compact ? "sr-only" : ""}>{PLAN_LABEL[plan]}</span>
  </span>;
}

export function PremiumLoyaltyBadge({ identity }: { identity: PremiumIdentity | undefined }) {
  if (!identity?.loyalty_name || identity.loyalty_months <= 0) return null;
  return <span title={`Marco permanente de ${identity.loyalty_months} ${identity.loyalty_months === 1 ? "mês" : "meses"} de apoio confirmado`}
    className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/20 bg-amber-100/5 px-2.5 py-1 text-[11px] font-semibold text-amber-100">
    <Crown className="h-3.5 w-3.5 shrink-0" aria-hidden />{identity.loyalty_name}
  </span>;
}
