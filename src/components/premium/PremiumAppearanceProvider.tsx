import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { usePremiumAppearanceQuery } from "@/hooks/usePremiumAppearance";
import { resolvePremiumAppearance } from "@/lib/premium/presentation";
import { PremiumAppearanceContext } from "./PremiumAppearanceContext";
import "./personalization.css";

export function PremiumAppearanceProvider({ children }: { children: ReactNode }) {
  const query = usePremiumAppearanceQuery();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [clock, updateClock] = useState(0);
  const expiry = query.data?.validUntil ?? null;

  // Revoke visuals at the exact entitlement boundary, even without another request.
  useEffect(() => {
    if (!expiry) return;
    const remaining = Date.parse(expiry) - Date.now();
    if (!Number.isFinite(remaining) || remaining <= 0) return;
    const timer = window.setTimeout(() => updateClock((value) => value + 1), Math.min(remaining + 1, 2_147_483_647));
    return () => window.clearTimeout(timer);
  }, [expiry, clock]);

  const hub = query.data;
  const now = Date.now();
  const value = useMemo(() => hub && !query.isError ? resolvePremiumAppearance({
    available: hub.available,
    plan: hub.plan,
    validUntil: hub.validUntil,
    themeId: hub.preferences.themeId,
    skinId: hub.preferences.skinId,
  }, now) : { theme: null, skin: null }, [hub, query.isError, now]);
  const themeId = pathname.startsWith("/ler/") ? null : value.theme?.id ?? null;

  useEffect(() => {
    const root = document.documentElement;
    if (themeId) root.setAttribute("data-premium-theme", themeId);
    else root.removeAttribute("data-premium-theme");
    return () => root.removeAttribute("data-premium-theme");
  }, [themeId]);

  return <PremiumAppearanceContext.Provider value={value}>{children}</PremiumAppearanceContext.Provider>;
}
