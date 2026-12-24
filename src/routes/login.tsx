import { createFileRoute, Link, useHydrated, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { googleEnabled } from "@/lib/google-login";
import { authDeadline, authMessage } from "@/lib/auth-request";

import { Button } from "@/components/common/EButton";
import { Field, Input } from "@/components/common/EInput";
import { Logo } from "@/components/Logo";
import { supabase } from "@/integrations/supabase/client";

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
  const google = useQuery({
    queryKey: ["google-login-enabled"],
    queryFn: googleEnabled,
    enabled: hydrated,
    staleTime: 60000,
    retry: false,
  });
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
      const { data, error: failure } = await authDeadline(
        supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: window.location.origin + "/login",
            skipBrowserRedirect: true,
            queryParams: { prompt: "select_account" },
          },
        }),
      );
      if (failure || !data.url) {
        setError("Não foi possível abrir o Google. Tente novamente ou entre com e-mail.");
        return;
      }
      window.location.assign(data.url);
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
        {google.data && (
          <>
            <Button
              type="button"
              size="lg"
              className="mt-5 w-full bg-white text-zinc-900 hover:bg-zinc-100"
              variant="secondary"
              disabled={loading}
              onClick={startGoogle}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.09-1.92 3.27-4.75 3.27-8.09Z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.98.66-2.23 1.06-3.71 1.06a6.6 6.6 0 0 1-6.17-4.56H2.14v2.84A11 11 0 0 0 12 23Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.83 14.08a6.6 6.6 0 0 1 0-4.16V7.08H2.14a11 11 0 0 0 0 9.84Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.36c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.55 10.55 0 0 0 12 1a11 11 0 0 0-9.86 6.08l3.69 2.84A6.6 6.6 0 0 1 12 5.36Z"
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
        )}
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
