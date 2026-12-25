import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import type { PublicEventTheme } from "@/hooks/useGlobalEventTheme";
import { useBrief, view, type Home } from "./api";
import "./theme.css";

export const sealKey = (uid?: string, start?: string) => ["anniversary-seal", uid, start];

export function ballTheme(
  active: boolean,
  day: number,
  start: string,
  opened: boolean,
): PublicEventTheme | null {
  if (!active || !opened || day < 1 || day > 6) return null;
  const midnight = start + "T00:00:00-03:00";
  return {
    id: "eternal-anniversary",
    event_type: "anniversary",
    name: "Aniversário Eterno",
    description: "O baile das seis noites",
    brand_name: "Eternal ✦ 3 anos",
    brand_tagline: "Três anos de histórias com você",
    announcement_text: "Aniversário Eterno",
    primary_color: "#8352cf",
    secondary_color: "#402762",
    accent_color: "#f6cd89",
    background_color: "#0d091b",
    decoration: "stars",
    banner_url: "/anniversary/castelo.webp",
    effects_intensity: 2,
    animations_enabled: true,
    starts_at: midnight,
    ends_at: new Date(Date.parse(midnight) + 6 * 86400000).toISOString(),
    status: "active",
    priority: 0,
  };
}

export function useBallTheme(uid: string | undefined, pathname: string) {
  const { data: ball } = useBrief(uid);
  const live = !!uid && !!ball?.active && ball.day >= 1 && ball.day <= 6;
  // The ballroom already loads the invitation. Elsewhere restore the saved seal once per session.
  const { data: opened } = useQuery({
    queryKey: sealKey(uid, ball?.start),
    enabled: live && ball?.introduced == null && pathname !== "/aniversario",
    queryFn: async () => (await view<Home>("home")).introduced,
    staleTime: (query) => (query.state.data ? Infinity : 60_000),
    retry: 1,
  });
  return useMemo(
    () =>
      live && ball ? ballTheme(live, ball.day, ball.start, !!(ball.introduced || opened)) : null,
    [live, ball, opened],
  );
}
