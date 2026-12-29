import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, LockKeyhole, Sparkles } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { PREMIUM_THEMES, canUsePremiumVisual } from "@/lib/premium/presentation";
import {
  fetchPremiumIdentities,
  type MemberChoice,
  type PremiumIdentity,
} from "@/lib/premium/identity";
import { PLAN_LABEL, type Profile } from "@/lib/types";
import { UserAvatar } from "@/components/UserAvatar";
import { regalia } from "./regalia";
import { MemberName } from "./MemberArt";
import { Button } from "@/components/common/EButton";

const slots = [
  ["member_frame", "Moldura", "Usar inventário"],
  ["member_nick", "Nick", "Sem efeito"],
  ["member_emblem", "Emblema", "Sem emblema"],
] as const;
type Part = (typeof slots)[number][0];
type Look = Record<Part, MemberChoice>;
const defaults: Look = { member_frame: "auto", member_nick: "auto", member_emblem: "auto" };

export function MemberStudio({ profile }: { profile: Profile }) {
  const q = useQuery({
    queryKey: ["premium-public-identity", profile.id],
    staleTime: 60000,
    queryFn: async () => (await fetchPremiumIdentities([profile.id])).get(profile.id) ?? null,
  });
  if (!q.data?.member_frame) return null;
  return <Studio key={profile.id + q.data.plan} profile={profile} identity={q.data} />;
}

function Studio({ profile, identity }: { profile: Profile; identity: PremiumIdentity }) {
  const qc = useQueryClient();
  const [part, choose] = useState<Part>("member_frame");
  const [draft, setDraft] = useState<Look | null>(null);
  const saved: Look = {
    member_frame: identity.member_frame ?? "auto",
    member_nick: identity.member_nick ?? "auto",
    member_emblem: identity.member_emblem ?? "auto",
  };
  const look = draft ?? saved;
  const standard = identity.plan === "eternal_sunshine" ? "sunshine" : "royal";
  const preview: PremiumIdentity = { ...identity, plan: "eternal_sunshine", ...look };
  for (const [key] of slots) if (look[key] === "auto") preview[key] = standard;
  preview.member_frame = look.member_frame;
  const locked = slots.some(([key]) =>
    PREMIUM_THEMES.some((t) => t.id === look[key] && !canUsePremiumVisual(identity.plan, t.plan)),
  );
  const changed = slots.some(([key]) => look[key] !== saved[key]);
  const save = useMutation({
    mutationFn: async (choice: Look) => {
      const { error } = await (supabase as SupabaseClient).rpc("save_member_signature", {
        p_frame: choice.member_frame,
        p_nick: choice.member_nick,
        p_emblem: choice.member_emblem,
      });
      if (error) throw error;
    },
    onSuccess: async (_, choice) => {
      qc.setQueryData(["premium-public-identity", profile.id], { ...identity, ...choice });
      setDraft(null);
      for (const prefix of ["comments", "ranking-members", "eternal-feed"])
        void qc.invalidateQueries({ queryKey: [prefix] });
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["premium-public-identity", profile.id] }),
  });
  function update(next: Look) {
    save.reset();
    setDraft(next);
  }
  const current = slots.find(([key]) => key === part)!;
  return (
    <details
      className="member-studio mb-4 overflow-hidden rounded-2xl border border-violet-300/25 bg-card"
      id="assinatura-visual"
    >
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3">
        <Sparkles size={20} className="shrink-0 text-violet-300" />
        <span className="min-w-0 flex-1">
          <strong className="block">Insígnias de membro</strong>
          <span className="text-xs text-muted-foreground">
            Moldura, nick e emblema ·{" "}
            {identity.plan === "free" ? "Experimentar" : PLAN_LABEL[identity.plan]}
          </span>
        </span>
        <ChevronDown size={18} />
      </summary>
      <fieldset
        disabled={save.isPending}
        className="grid min-w-0 gap-4 p-4 pt-0 md:grid-cols-[minmax(210px,1fr)_2fr]"
      >
        <div className="member-sample flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-3 py-6 text-center">
          <div className="my-4">
            <UserAvatar
              userId={profile.id}
              username={profile.username}
              avatarPath={profile.avatar_path}
              avatarUrl={profile.avatar_url}
              size={86}
              autoDesign={standard}
              signature={preview}
            />
          </div>
          <strong className="max-w-full break-words text-xl">
            <MemberName identity={preview}>{profile.display_name || profile.username}</MemberName>
          </strong>
          <span className="text-xs text-slate-300">@{profile.username}</span>
        </div>
        <div className="min-w-0 space-y-3">
          <div
            className="grid grid-cols-3 gap-1 rounded-xl bg-background p-1"
            role="group"
            aria-label="Parte da insígnia"
          >
            {slots.map(([key, label]) => (
              <button
                key={key}
                type="button"
                className="min-h-11 rounded-lg text-xs font-bold text-muted-foreground aria-pressed:bg-primary/20 aria-pressed:text-foreground"
                aria-pressed={part === key}
                onClick={() => choose(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {PREMIUM_THEMES.map((t) => {
              const item = regalia[t.id],
                Icon = item.Icon;
              return (
                <button
                  type="button"
                  key={t.id}
                  className="flex min-h-14 items-center gap-2 rounded-xl border p-2 text-left text-xs font-semibold"
                  style={{
                    background: t.background,
                    color: item.light,
                    borderColor: look[part] === t.id ? item.color : "transparent",
                  }}
                  aria-pressed={look[part] === t.id}
                  onClick={() => update({ ...look, [part]: t.id })}
                >
                  <Icon size={18} className="shrink-0" style={{ color: item.color }} />
                  <span className="min-w-0 flex-1 break-words">
                    {part === "member_emblem"
                      ? item.mark
                      : part === "member_nick"
                        ? t.name
                        : item.label}
                  </span>
                  {!canUsePremiumVisual(identity.plan, t.plan) && (
                    <LockKeyhole className="shrink-0" size={13} aria-label={PLAN_LABEL[t.plan]} />
                  )}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 text-xs">
            {(["auto", "off"] as const).map((v) => (
              <button
                key={v}
                type="button"
                className="min-h-11 text-muted-foreground aria-pressed:text-foreground aria-pressed:underline"
                aria-pressed={look[part] === v}
                onClick={() => update({ ...look, [part]: v })}
              >
                {v === "auto" ? "Automático" : current[2]}
              </button>
            ))}
            <button
              type="button"
              className="min-h-11 text-violet-300"
              onClick={() =>
                update({
                  member_frame: look[part],
                  member_nick: look[part],
                  member_emblem: look[part],
                })
              }
            >
              Combinar os três
            </button>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            No automático, sua moldura equipada tem prioridade. Ao escolher outra aqui, ela aparece
            no perfil, nos comentários e no ranking enquanto o plano estiver ativo. Seu @ continua
            igual.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {identity.plan === "free" || locked ? (
              <Link
                to="/planos"
                className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
              >
                {identity.plan === "free" ? "Conhecer os planos" : "Ver Eternal Sunshine"}
              </Link>
            ) : (
              <Button
                type="button"
                disabled={!changed || save.isPending}
                onClick={() => save.mutate(look)}
              >
                {save.isPending ? "Salvando…" : "Salvar insígnia"}
              </Button>
            )}
            {changed && (
              <button type="button" onClick={() => update(saved)} className="min-h-11 text-sm">
                Desfazer
              </button>
            )}
            <button
              type="button"
              className="min-h-11 text-xs underline"
              onClick={() => update(defaults)}
            >
              Restaurar padrão
            </button>
          </div>
          {save.isSuccess && (
            <p role="status" className="text-sm text-green-300">
              Insígnia salva.
            </p>
          )}
          {save.isError && (
            <p role="alert" className="text-sm text-rose-300">
              Não foi possível salvar. Confira sua assinatura ou tente novamente.
            </p>
          )}
        </div>
      </fieldset>
    </details>
  );
}
