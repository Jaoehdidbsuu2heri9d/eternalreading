import { createFileRoute, Link, useHydrated, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { z } from "zod";
import { authDeadline, authMessage } from "@/lib/auth-request";

import { Button } from "@/components/common/EButton";
import { Field, Input } from "@/components/common/EInput";
import { Logo } from "@/components/Logo";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";

export const Route = createFileRoute("/login")({
  validateSearch: z.object({ acesso: z.enum(["conexao", "sessao"]).optional().catch(undefined) }),
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Entrar — Eternal" },
      {
        name: "description",
        content: "Acesse sua conta na comunidade Eternal e continue suas leituras.",
      },
      { property: "og:title", content: "Entrar — Eternal" },
      { property: "og:description", content: "Acesse sua conta na comunidade Eternal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const hydrated = useHydrated();
  const { acesso } = Route.useSearch();
  const [visible, show] = useState(false);
  const [caps, setCaps] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"google" | "login" | "resend" | "retry" | null>(null);
  const [slow, setSlow] = useState(false);
  const submitted = useRef(false);
  const passwordField = useRef<HTMLInputElement>(null);
  const loading = !hydrated || busy !== null;

  useEffect(() => {
    if (acesso) return;
    let live = true;
    const cancelled =
      new URLSearchParams(window.location.hash.slice(1)).has("error") ||
      new URLSearchParams(window.location.search).has("error");
    void authDeadline(supabase.auth.getSession())
      .then(({ data }) => {
        if (live && !submitted.current && cancelled) {
          setError(
            "A entrada com Google foi cancelada ou expirou. Tente novamente ou use seu e-mail.",
          );
          window.history.replaceState(window.history.state, "", window.location.pathname);
          return;
        }
        if (live && data.session && !submitted.current)
          void navigate({ to: "/inicio", replace: true });
      })
      .catch(() => {
        /* The form stays available if storage is blocked. */
      });
    return () => {
      live = false;
    };
  }, [acesso, navigate]);

  // A password sign-in writes to the shared session. Don't start a competing
  // request if the first one is still pending in the auth SDK.
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => setSlow(true), 15000);
    return () => clearTimeout(timer);
  }, [busy]);

  async function run(action: NonNullable<typeof busy>, task: () => Promise<void>) {
    if (loading) return;
    submitted.current = true;
    setError("");
    setNotice("");
    if (!navigator.onLine) {
      setError("Você está sem internet. Reconecte e tente novamente.");
      return;
    }
    setBusy(action);
    try {
      await task();
    } catch {
      setError(authMessage({}));
    } finally {
      setBusy(null);
      setSlow(false);
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    void run("login", async () => {
      setConfirmation("");
      const { error: failure, data } = await supabase.auth.signInWithPassword({ email, password });
      if (failure || !data.session) {
        if (failure?.code === "email_not_confirmed") setConfirmation(email);
        if (failure?.code === "invalid_credentials") passwordField.current?.select();
        setError(authMessage(failure ?? {}));
        return;
      }
      await navigate({ to: "/inicio", replace: true });
    });
  }

  function startGoogle() {
    void run("google", async () => {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin + "/login",
        extraParams: { prompt: "select_account" },
      });
      if (result.error) {
        setError("Não foi possível abrir o Google. Tente novamente ou entre com e-mail.");
        return;
      }
      if (result.redirected) return;
      const { data, error: failure } = await authDeadline(supabase.auth.getSession());
      if (failure || !data.session) {
        setError("Não foi possível confirmar sua entrada. Tente novamente ou entre com e-mail.");
        return;
      }
      await navigate({ to: "/inicio", replace: true });
    });
  }

  function resend() {
    void run("resend", async () => {
      const { error: failure } = await authDeadline(
        supabase.auth.resend({
          type: "signup",
          email: confirmation,
          options: { emailRedirectTo: window.location.origin + "/login" },
        }),
      );
      if (failure) {
        setError(authMessage(failure));
        return;
      }
      setConfirmation("");
      setNotice("Confira o novo link na sua caixa de entrada ou no spam.");
    });
  }

  return (
    <div className="flex min-h-[100dvh] items-center justify-center px-4 py-6">
      <div className="w-full max-w-md surface-panel p-5 sm:p-8">
        <Logo className="mb-6" />
        <h1 className="text-2xl font-semibold">Bem-vindo de volta</h1>
        <p className="mt-1 text-sm text-muted-foreground">Entre para continuar suas leituras.</p>

        {acesso === "sessao" && (
          <p role="status" className="mt-3 text-sm text-muted-foreground">
            Entre com sua conta para acessar esta página.
          </p>
        )}
        {acesso === "conexao" && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-border bg-secondary/60 p-4 text-sm"
          >
            Não conseguimos verificar sua sessão. Tente continuar sem digitar a senha novamente.
            <Button
              type="button"
              className="mt-3 w-full"
              variant="outline"
              disabled={loading}
              onClick={() => void run("retry", () => navigate({ to: "/inicio", replace: true }))}
            >
              {busy === "retry" ? "Verificando…" : "Verificar sessão"}
            </Button>
          </div>
        )}
        <>
            <Button
              type="button"
              size="lg"
              className="mt-5 w-full gap-2.5 border-[#8E918F] bg-[#131314] px-3 text-sm leading-5 text-[#E3E3E3] hover:bg-[#1F1F1F]"
              variant="outline"
              disabled={loading}
              onClick={startGoogle}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" className="shrink-0" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              {busy === "google" ? "Abrindo Google…" : "Continuar com Google"}
            </Button>
            <p className="mt-2 text-center text-xs text-muted-foreground">
              Já tem conta? Escolha o mesmo e-mail da Eternal.
            </p>
            <div className="mt-4 flex items-center gap-3 text-xs text-muted-foreground">
              <hr className="flex-1 border-border" />
              ou use seu e-mail
              <hr className="flex-1 border-border" />
            </div>
        </>
        <form method="post" aria-busy={loading} onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Field label="E-mail" htmlFor="email">
            <Input
              id="email"
              type="email"
              name="email"
              className="h-12 text-base"
              autoComplete="username"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="voce@exemplo.com"
              readOnly={loading}
              onChange={() => {
                setError("");
                setConfirmation("");
                setNotice("");
              }}
              required
            />
          </Field>
          <Field label="Senha" htmlFor="senha">
            <div className="relative">
              <Input
                id="senha"
                ref={passwordField}
                type={visible ? "text" : "password"}
                name="password"
                className="h-12 pr-12 text-base"
                autoComplete="current-password"
                required
                readOnly={loading}
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Sua senha"
                onKeyDown={(e) => setCaps(e.getModifierState("CapsLock"))}
                onKeyUp={(e) => setCaps(e.getModifierState("CapsLock"))}
                onBlur={() => setCaps(false)}
                onChange={() => setError("")}
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-xl text-muted-foreground hover:text-foreground"
                aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
                disabled={!hydrated}
                onClick={() => show(!visible)}
              >
                {visible ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
            {caps && (
              <p role="status" className="text-sm text-amber-300">
                Caps Lock ativado
              </p>
            )}
          </Field>
          {notice && (
            <p role="status" className="text-sm">
              {notice}
            </p>
          )}
          {slow && (
            <div role="status" className="text-sm">
              A conexão está demorando.{" "}
              <button type="button" className="underline" onClick={() => window.location.reload()}>
                Recarregar e tentar de novo
              </button>
            </div>
          )}
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}

          {confirmation && (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={loading}
              onClick={resend}
            >
              {busy === "resend" ? "Enviando…" : "Reenviar confirmação"}
            </Button>
          )}
          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {!hydrated ? (
              "Carregando…"
            ) : busy === "login" ? (
              <>
                <LoaderCircle className="animate-spin" size={18} />
                Entrando…
              </>
            ) : (
              "Entrar"
            )}
          </Button>
        </form>

        <p className="mt-4 text-center text-sm">
          <Link
            to="/esqueci-senha"
            className="inline-flex min-h-11 items-center font-semibold text-foreground underline underline-offset-4"
          >
            Esqueci minha senha
          </Link>
        </p>

        <p className="mt-2 text-center text-sm text-muted-foreground">
          Recebeu um código de convite?{" "}
          <Link
            to="/convite"
            className="whitespace-nowrap font-semibold text-foreground underline underline-offset-4"
          >
            Criar conta
          </Link>
        </p>
      </div>
    </div>
  );
}
