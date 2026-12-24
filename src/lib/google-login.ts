import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { authDeadline } from "./auth-request";

export async function googleState() {
  const { data, error } = await authDeadline(
    (supabase as SupabaseClient).rpc("google_login_state"),
  );
  if (error || !["invite", "member", "redeemed", "ready"].includes(data))
    throw new Error("Falha ao verificar o acesso.");
  return data as "invite" | "member" | "redeemed" | "ready";
}

export async function googleEnabled() {
  const url = import.meta.env["VITE_SUPABASE_URL"];
  const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return false;
  const res = await fetch(new URL("/auth/v1/settings", url), {
    headers: { apikey: key },
    signal: AbortSignal.timeout?.(8000),
  });
  if (!res.ok || (await res.json()).external?.google !== true) return false;
  await googleState();
  return true;
}
