import { createContext, useContext } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface PublicEventTheme {
  id: string;
  name: string;
  description: string;
  event_type: string;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  background_color: string;
  banner_url: string | null;
  decoration: string;
  effects_intensity: number;
  animations_enabled: boolean;
  starts_at: string | null;
  ends_at: string | null;
  status: "draft" | "scheduled" | "active" | "archived";
  priority: number;
  brand_name?: string | null;
  brand_tagline?: string | null;
  announcement_text?: string | null;
}
type EventThemeWindow = Pick<PublicEventTheme, "status" | "starts_at" | "ends_at" | "priority">;

export function isEventThemeVisible(theme: EventThemeWindow, now = Date.now()): boolean {
  if (theme.status !== "active" && theme.status !== "scheduled") return false;
  const startsAt = theme.starts_at ? Date.parse(theme.starts_at) : Number.NEGATIVE_INFINITY;
  const endsAt = theme.ends_at ? Date.parse(theme.ends_at) : Number.POSITIVE_INFINITY;
  return startsAt <= now && endsAt > now;
}
export function pickDisplayEventTheme<T extends EventThemeWindow>(
  themes: T[],
  now = Date.now(),
): T | null {
  return (
    [...themes]
      .filter((theme) => isEventThemeVisible(theme, now))
      .sort((a, b) => b.priority - a.priority)[0] ?? null
  );
}

const LEGACY_COLUMNS =
  "id,name,description,event_type,primary_color,secondary_color,accent_color,background_color,banner_url,decoration,effects_intensity,animations_enabled,starts_at,ends_at,status,priority";
const EVENT_COLUMNS = LEGACY_COLUMNS + ",brand_name,brand_tagline,announcement_text";

async function fetchGlobalEventTheme(): Promise<PublicEventTheme | null> {
  const baseQuery = (columns: string) =>
    supabase
      .from("site_event_themes")
      .select(columns)
      .in("status", ["active", "scheduled"])
      .order("priority", { ascending: false })
      .order("id")
      .limit(30)
      .overrideTypes<PublicEventTheme[], { merge: false }>();
  let result = await baseQuery(EVENT_COLUMNS);
  // Keep old campaigns visible while migration 0041 is being applied.
  if (result.error) result = await baseQuery(LEGACY_COLUMNS);
  if (result.error) throw result.error;
  const selected = pickDisplayEventTheme(result.data ?? [], Date.now());
  return selected
    ? {
        ...selected,
        brand_name: selected.brand_name ?? null,
        brand_tagline: selected.brand_tagline ?? "",
        announcement_text: selected.announcement_text ?? "",
      }
    : null;
}

export const DisplayTheme = createContext<PublicEventTheme | null>(null);

export function useGlobalEventTheme() {
  return { data: useContext(DisplayTheme) };
}

// Chest progress belongs to the scheduled server campaign, even during a personal celebration.
export function useScheduledEventTheme(poll = true) {
  return useQuery({
    queryKey: ["global-event-theme"],
    queryFn: fetchGlobalEventTheme,
    refetchInterval: poll ? 60_000 : false,
    staleTime: 60_000,
    retry: 1,
  });
}
