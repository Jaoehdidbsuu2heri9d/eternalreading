import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, Save } from "lucide-react";
import { z } from "zod";

import { Button } from "@/components/common/EButton";
import { supabase } from "@/integrations/supabase/client";
import type { Profile } from "@/lib/types";

export const profileIdentitySchema = z.object({
  display_name: z.string().trim().max(40, "Nome muito longo"),
  bio: z.string().trim().max(300, "Biografia muito longa"),
});

type EditableProfile = Profile & { achievement_animations?: boolean };
const field = "w-full min-w-0 rounded-xl border border-border bg-input px-3 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60";

/** O mesmo formulário de identidade é usado no perfil e nas configurações. */
export function ProfileDetailsForm({
  profile,
  userId,
  showAnimations = false,
}: {
  profile: EditableProfile;
  userId: string;
  showAnimations?: boolean;
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    display_name: profile.display_name ?? "",
    bio: profile.bio ?? "",
  });
  const [animations, setAnimations] = useState(profile.achievement_animations ?? true);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      if (userId !== profile.id) throw new Error("Perfil não autorizado.");
      const parsed = profileIdentitySchema.parse(form);
      const { data, error } = await supabase
        .from("profiles")
        .update({
          display_name: parsed.display_name || null,
          bio: parsed.bio || null,
          ...(showAnimations ? { achievement_animations: animations } : {}),
        })
        .eq("id", userId)
        .select("id")
        .single();
      if (error || data?.id !== userId) throw error ?? new Error("Perfil não atualizado.");
    },
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["profile"] }),
        qc.invalidateQueries({ queryKey: ["profile-by-username"] }),
        qc.invalidateQueries({ queryKey: ["reading-leaderboard"] }),
      ]);
      setMessage({ ok: true, text: "Perfil atualizado!" });
    },
    onError: () => setMessage({ ok: false, text: "Não foi possível salvar. Confira sua conexão e tente novamente." }),
  });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (save.isPending || userId !== profile.id) return;
    const parsed = profileIdentitySchema.safeParse(form);
    if (!parsed.success) {
      setMessage({ ok: false, text: parsed.error.issues[0]?.message ?? "Dados inválidos" });
      return;
    }
    setMessage(null);
    save.mutate();
  };

  if (userId !== profile.id) return null;

  return (
    <form onSubmit={submit} className="surface-panel space-y-4 rounded-2xl p-4 sm:p-5">
      <label className="block space-y-1.5 text-sm">
        <span className="font-medium">Nome de exibição</span>
        <input className={field} value={form.display_name} maxLength={40}
          placeholder={profile.username} disabled={save.isPending}
          onChange={(event) => { setMessage(null); setForm((current) => ({ ...current, display_name: event.target.value })); }} />
        <span className="block text-right text-xs text-muted-foreground">{form.display_name.length}/40</span>
      </label>
      <label className="block space-y-1.5 text-sm">
        <span className="font-medium">Biografia</span>
        <textarea rows={4} className={field + " resize-y"} value={form.bio} maxLength={300}
          placeholder="Conte um pouco sobre você e suas leituras favoritas..." disabled={save.isPending}
          onChange={(event) => { setMessage(null); setForm((current) => ({ ...current, bio: event.target.value })); }} />
        <span className="block text-right text-xs text-muted-foreground">{form.bio.length}/300</span>
      </label>
      {showAnimations && (
        <label className="flex items-start gap-3 rounded-xl border border-border p-3 text-sm">
          <input type="checkbox" className="mt-1" checked={animations} disabled={save.isPending}
            onChange={(event) => { setMessage(null); setAnimations(event.target.checked); }} />
          <span><strong className="block">Avisos do Sistema</strong><span className="text-muted-foreground">Exibir missões concluídas, despertares e presentes divinos.</span></span>
        </label>
      )}
      {message && <p role={message.ok ? "status" : "alert"} className={message.ok ? "flex items-center gap-2 text-sm text-success" : "text-sm text-destructive"}>{message.ok && <Check className="h-4 w-4 shrink-0" aria-hidden />}{message.text}</p>}
      <Button type="submit" disabled={save.isPending} className="w-full sm:w-auto">
        {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Save className="h-4 w-4" aria-hidden />}
        {save.isPending ? "Salvando..." : "Salvar alterações"}
      </Button>
    </form>
  );
}
