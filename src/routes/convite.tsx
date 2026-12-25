import { authDeadline, authMessage } from "@/lib/auth-request";
import { z } from "zod";
import { createFileRoute, Link, useHydrated, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { KeyRound } from "lucide-react";

import { Button } from "@/components/common/EButton";
import { Field, Input } from "@/components/common/EInput";
import { Logo } from "@/components/Logo";
import { InviteCommunityCTA } from "@/components/InviteCommunityCTA";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/convite")({
  validateSearch: z.object({
    google: z.boolean().optional().catch(undefined),
    ref: z.string().regex(/^EC-[a-f0-9]{12}$/i).optional().catch(undefined),
    confirmar: z.boolean().optional().catch(undefined),
  }),
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Convite — Eternal" },
      {
        name: "description",
        content: "Digite seu código de convite para entrar na comunidade fechada Eternal.",
      },
      { property: "og:title", content: "Convite — Eternal" },
      { property: "og:description", content: "Comunidade fechada de leitura, só com convite." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: InvitePage,
});

const MAX_ATTEMPTS = 5;

function InvitePage() {
  const navigate = useNavigate();
  const hydrated = useHydrated();
  const { google, ref, confirmar } = Route.useSearch();
  const [code, setCode] = useState(() => {
    if (ref) return ref;
    if (google && typeof window !== "undefined") {
      try { return sessionStorage.getItem("connect-invite") ?? ""; }
      catch { return ""; }
    }
    return "";
  });
  const confirming = !!(confirmar && ref && !google);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // Proteção simples contra tentativas repetidas de adivinhar o código.
  const attempts = useRef(0);
  const [blockedUntil, setBlockedUntil] = useState(0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (Date.now() < blockedUntil) {
      setError("Muitas tentativas. Aguarde um minuto antes de tentar novamente.");
      return;
    }
    setLoading(true);
    setError(null);
    let data: boolean | null;
    let profileName: unknown;
    try {
      if (google) {
        const result = await authDeadline(supabase.auth.getUser());
        if (result.data.user?.app_metadata["provider"] !== "google") {
          setLoading(false);
          setError("Entre com o Google novamente para validar o convite.");
          return;
        }
      }
      if (confirming) {
        const { data: account } = await authDeadline(supabase.auth.getUser());
        profileName = account.user?.user_metadata["connect_name"];
        if (!account.user?.email_confirmed_at || account.user.user_metadata["connect_code"] !== ref) {
          setLoading(false);
          setError("Abra o link de confirmação enviado para seu e-mail.");
          return;
        }
      }
      const result = await authDeadline(
        supabase.rpc(google || confirming ? "redeem_invite_code" : "validate_invite_code", {
          p_code: code.trim(),
        }),
      );
      if (result.error) throw result.error;
      data = result.data;
      if (data && confirming) {
        const created = await authDeadline(
          supabase.rpc("ensure_profile", typeof profileName === "string" ? { p_username: profileName } : {}),
        );
        if (created.error) throw created.error;
      }
    } catch {
      setLoading(false);
      setError(authMessage({}));
      return;
    }
    setLoading(false);

    if (!data) {
      attempts.current += 1;
      if (attempts.current >= MAX_ATTEMPTS) {
        setBlockedUntil(Date.now() + 60_000);
        attempts.current = 0;
      }
      setError("Código inválido, expirado ou já utilizado.");
      return;
    }
    if (google || confirming) {
      try { sessionStorage.removeItem("connect-invite"); } catch { /* Storage is optional. */ }
      void navigate({ to: "/inicio", replace: true });
      return;
    }
    navigate({ to: "/cadastro", search: { code: code.trim() } });
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-md surface-panel p-5 sm:p-8">
        <Logo className="mb-6" />
        <span className="gradient-eternal mb-4 flex h-11 w-11 items-center justify-center rounded-xl text-primary-foreground">
          <KeyRound className="h-5 w-5" aria-hidden />
        </span>
        <p className="mb-2 text-xs font-medium uppercase text-muted-foreground">
          {google ? "Google · Última etapa" : ref ? "Eternal Connect" : "Criar conta · Etapa 1 de 2"}
        </p>
        <h1 className="text-2xl font-semibold">Seu convite para a Eternal</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {google
            ? "Esta conta Google ainda não tem perfil na Eternal. Use um convite ou volte e escolha o e-mail da sua conta existente."
            : confirming ? "Confirme o convite para finalizar seu cadastro."
            : "Use o código de um leitor ou o convite da comunidade oficial do WhatsApp."}
        </p>

        {!ref && !google && <div className="mt-6"><InviteCommunityCTA /></div>}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4 border-t border-border pt-6">
          <Field
            label="Código de convite"
            htmlFor="codigo"
            hint="Use o código que você recebeu."
          >
            <Input
              id="codigo"
              required
              autoComplete="off"
              spellCheck={false}
              aria-invalid={!!error}
              aria-describedby={
                error ? "invite-community-help invite-error" : "invite-community-help"
              }
              readOnly={confirming}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="XXXX-XXXX"
              className={
                error ? "uppercase border-destructive focus-visible:ring-destructive" : "uppercase"
              }
            />
          </Field>

          {error ? (
            <p
              id="invite-error"
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm leading-relaxed text-destructive"
            >
              {error}
            </p>
          ) : null}

          <Button type="submit" className="w-full" disabled={!hydrated || loading}>
            {loading ? "Verificando..." : "Validar código"}
          </Button>
        </form>

        {ref && !google && !confirming && (
          <Link to="/login" className="mt-4 block rounded-xl border border-border p-3 text-center text-sm" onClick={() => {
            try { sessionStorage.setItem("connect-invite", code.trim()); } catch { /* Manual entry remains available. */ }
          }}>Acessar a tela de login com Google</Link>
        )}
        {google ? (
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            className="mt-5 w-full"
            onClick={async () => {
              setLoading(true);
              try {
                const { error: failure } = await authDeadline(
                  supabase.auth.signOut({ scope: "local" }),
                );
                if (failure) throw failure;
                await navigate({ to: "/login", replace: true });
              } catch {
                setError(authMessage({}));
                setLoading(false);
              }
            }}
          >
            Voltar e trocar de conta
          </Button>
        ) : (
          <p className="mt-6 text-center text-sm text-muted-foreground">
            Já tem conta?{" "}
            <Link
              to="/login"
              className="rounded-sm text-primary-foreground underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Entrar
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
