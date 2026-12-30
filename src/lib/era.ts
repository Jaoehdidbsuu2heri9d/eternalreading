import { toast } from "sonner";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

// Calendar copy for migration 0111. The server controls the countdown and claims.
export const firstDawn = {
  opening: "4 de janeiro de 2027, à meia-noite de Brasília",
  closing: "10/01/2027 às 23h59 de Brasília",
};

export async function era<T>(op: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await (supabase as SupabaseClient).rpc("era_hub", { op, args });
  if (error || !data) throw new Error("Não foi possível consultar a Eternal.");
  return data as T;
}

export async function replyWithImage(input: Record<string, unknown>, image: File) {
  const file = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1]!);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(image);
  });
  const { error } = await (supabase as SupabaseClient).rpc("era_reply", {
    args: { ...input, mime: image.type, file },
  });
  if (error) throw error;
  toast.success("Resposta publicada. A imagem aguarda aprovação.");
}
