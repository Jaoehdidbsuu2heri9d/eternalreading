import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export async function system(code?: string) {
  const { data, error } = await supabase.rpc(
    "eternal_system",
    code === undefined ? {} : { p_activate: code },
  );
  if (error) throw error;
  return data ?? [];
}
export function useAwakenings(userId: string) {
  return useQuery({
    queryKey: ["eternal-system", userId],
    queryFn: () => system(),
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export async function classProgress(code: string, branch?: string) {
  const { data, error } = await supabase.rpc(
    "class_progress",
    branch ? { p_branch: branch, p_code: code } : {},
  );
  if (error || data?.[0]?.code !== code) throw new Error("Classe indisponível");
  return data[0];
}
export function useClassProgress(userId: string, code: string) {
  return useQuery({
    queryKey: ["class-progress", userId, code],
    enabled: !!code,
    queryFn: () => classProgress(code),
    retry: false,
  });
}
