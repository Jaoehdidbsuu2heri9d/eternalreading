import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { AlertCircle, ArrowUpRight, Check, RefreshCw, X } from "lucide-react";
import { PixPaymentDialog } from "@/components/billing/PixPaymentDialog";

import { Button } from "@/components/common/EButton";
import { Field, Input } from "@/components/common/EInput";
import { PageHeader } from "@/components/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { useProfile, useSession } from "@/hooks/useAuth";
import { startCheckout } from "@/lib/billing.functions";
import { subscriptionCheckoutDestination } from "@/lib/billing-ui";

export const Route = createFileRoute("/_authenticated/planos")({
  head: () => ({
    meta: [
      { title: "Planos Eternal — Eternal" },
      { name: "description", content: "Assine Eternal ou Eternal Sunshine com PIX ou cartão e ganhe benefícios exclusivos." },
      { property: "og:title", content: "Planos Eternal — Eternal" },
      { property: "og:description", content: "Apoie a comunidade Eternal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PlansPage,
});

type Paid = "eternal" | "eternal_sunshine";

/** Planos com comparação e assinatura via checkout seguro do provedor. */
function PlansPage() {
  const { user } = useSession();
  const { data: profile } = useProfile(user);
  const [chosen, setChosen] = useState<{ id: Paid; name: string; price: string; priceCents: number } | null>(null);
  const [pix, setPix] = useState<{ subscriptionId: string; userId: string } | null>(null);
  const plans = useQuery({
    queryKey: ["plans"],
    queryFn: async () => {
      const { data, error } = await supabase.from("subscription_plans").select("*").order("sort");
      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
      <PageHeader title="Planos Eternal" subtitle="A leitura é sempre gratuita para membros. Escolha benefícios extras para personalizar sua experiência e apoiar a comunidade." />
      <section className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-primary/20 bg-gradient-to-br from-[#20152e] via-card to-[#111a24] p-5 sm:p-6">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[.16em] text-primary">Sua jornada na Eternal</p>
          <h2 className="mt-1 text-xl font-black">{profile?.plan ? (profile.plan === "free" ? "Você está no plano Membro" : "Seu plano atual é " + (profile.plan === "eternal_sunshine" ? "Eternal Sunshine" : "Eternal")) : "Conheça os planos"}</h2>
          <p className="mt-1 text-sm text-muted-foreground">Gerencie seu plano, confira benefícios ativos e acompanhe pagamentos na área da assinatura.</p>
        </div>
        <Link to="/assinatura" className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl border border-border bg-background/50 px-4 py-2.5 text-sm font-semibold transition hover:border-primary/40 hover:bg-primary/5">
          Minha assinatura
        </Link>
      </section>
      {plans.isLoading ? (
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => <div key={index} className="h-80 animate-pulse rounded-2xl border border-border bg-card" />)}
        </div>
      ) : plans.isError ? (
        <section role="alert" className="rounded-3xl border border-destructive/25 bg-card p-7 text-center">
          <AlertCircle className="mx-auto h-9 w-9 text-destructive" aria-hidden />
          <h2 className="mt-3 text-lg font-bold">Os planos não carregaram</h2>
          <p className="mt-2 text-sm text-muted-foreground">Nenhuma alteração foi feita na sua assinatura.</p>
          <Button className="mt-4" variant="secondary" onClick={() => void plans.refetch()}>
            <RefreshCw className="mr-2 h-4 w-4" aria-hidden /> Tentar novamente
          </Button>
        </section>
      ) : (
      <div className="grid gap-4 md:grid-cols-3">
        {(plans.data ?? []).map((p) => {
          const current = profile?.plan === p.id;
          const top = p.id === "eternal_sunshine";
          return (
            <div key={p.id} className={`surface-panel flex flex-col rounded-2xl p-6 ${top ? "glow-ring" : ""}`}>
              <p className={`text-xl font-bold ${p.id !== "free" ? "text-gradient-eternal" : ""}`}>{p.name}</p>
              <p className="text-sm text-muted-foreground">{p.tagline}</p>
              <p className="my-4 text-2xl font-semibold">{p.price_label}</p>
              {p.id !== "free" && <p className="-mt-3 mb-4 text-xs text-muted-foreground">Cobrança mensal • PIX ou cartão</p>}
              <ul className="mb-6 flex-1 space-y-2 text-sm">
                {p.perks.map((perk) => (
                  <li key={perk} className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-primary" aria-hidden />{perk}</li>
                ))}
              </ul>
              {p.id === "free" ? (
                <Button variant="secondary" disabled>{current ? "Seu plano" : "Incluído"}</Button>
              ) : current ? (
                <Button variant="secondary" disabled>Seu plano</Button>
              ) : (
                <Button disabled={!p.price_cents || p.price_cents <= 0} onClick={() => setChosen({ id: p.id as Paid, name: p.name, price: p.price_label, priceCents: p.price_cents ?? 0 })}>Assinar {p.name}</Button>
              )}
            </div>
          );
        })}
      </div>
      )}
      <section className="mt-6 grid gap-3 md:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card/60 p-4">
          <p className="text-sm font-semibold">Confirmação segura</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">O plano só muda quando o servidor recebe e valida a confirmação do pagamento.</p>
        </div>
        <div className="rounded-2xl border border-border bg-card/60 p-4">
          <p className="text-sm font-semibold">Leitura gratuita</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">A biblioteca e os capítulos continuam disponíveis para todos os membros.</p>
        </div>
        <div className="rounded-2xl border border-border bg-card/60 p-4">
          <p className="text-sm font-semibold">Controle da renovação</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Acompanhe o status e solicite o cancelamento da renovação na área Minha assinatura.</p>
        </div>
      </section>
      {chosen && user && <CheckoutDialog key={user.id} plan={chosen} onClose={() => setChosen(null)} onPix={subscriptionId => { setChosen(null); setPix({ subscriptionId, userId: user.id }); }} />}
      {pix && user?.id === pix.userId && <PixPaymentDialog key={pix.subscriptionId} subscriptionId={pix.subscriptionId} userId={pix.userId} onClose={() => setPix(null)}/> }
    </div>
  );
}

function CheckoutDialog({ plan, onClose, onPix }: { plan: { id: Paid; name: string; price: string; priceCents: number }; onClose: () => void; onPix: (id: string) => void }) {
  const checkout = useServerFn(startCheckout);
  const [cpf, setCpf] = useState("");
  const [method, setMethod] = useState<"PIX" | "CREDIT_CARD">("PIX");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [hosted, setHosted] = useState<{ url: string; sandbox: boolean } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || hosted) return;
    setBusy(true); setErr(null);
    try {
      const result = await checkout({ data: { plan: plan.id, method, cpf, expectedPriceCents: plan.priceCents } });
      const destination = subscriptionCheckoutDestination(result, method);
      if (destination.kind === "pix") {
        const { subscriptionId } = destination;
        onPix(subscriptionId);
        return;
      }
      setHosted({ url: destination.url, sandbox: destination.sandbox });
      setCpf("");
    } catch (e) {
      const m = (e as Error).message;
      setErr(m.includes("CPF") ? "CPF inválido." : m || "Não foi possível iniciar o pagamento.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-label={`Assinar ${plan.name}`} className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4" onClick={() => { if (!busy) onClose(); }}>
      <form onSubmit={submit} className="surface-panel max-h-[90dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <p className="text-lg font-semibold">Assinar {plan.name}</p>
          <button type="button" disabled={busy} onClick={onClose} aria-label="Fechar"><X className="h-5 w-5" /></button>
        </div>
        <p className="text-sm text-muted-foreground">{plan.price} • renovação mensal, cancele quando quiser.</p>
        {hosted ? <div className="space-y-3"><p className="text-sm text-muted-foreground">{hosted.sandbox ? "Ambiente de testes. Esta cobrança não é um pagamento real." : "Abra o pagamento seguro do cartão no Asaas em uma nova aba. Sua assinatura só será ativada após a confirmação."}</p><a href={hosted.url} target="_blank" rel="noopener noreferrer" className="gradient-eternal flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-primary-foreground">{hosted.sandbox ? "Abrir teste no Asaas" : "Abrir cartão no Asaas"} <ArrowUpRight className="h-4 w-4" aria-hidden/></a><Link to="/assinatura" className="block py-2 text-center text-sm font-medium">Minha assinatura</Link></div> : <>
        <fieldset disabled={busy} className="space-y-2">
          <legend className="text-sm font-medium">Forma de pagamento</legend>
          <div className="grid grid-cols-2 gap-2">
            {(["PIX", "CREDIT_CARD"] as const).map((m) => (
              <button key={m} type="button" aria-pressed={method === m} onClick={() => setMethod(m)}
                className={`rounded-xl px-3 py-2 text-sm font-medium ${method === m ? "gradient-eternal text-primary-foreground" : "bg-surface-2 text-muted-foreground"}`}>
                {m === "PIX" ? "PIX" : "Cartão de crédito"}
              </button>
            ))}
          </div>
        </fieldset>
        <p className="text-xs text-muted-foreground">{method === "PIX" ? "No Pix, pague a cobrança mensal com QR Code ou Copia e Cola aqui na Eternal. Não é débito automático." : "No cartão, após o primeiro pagamento, o Asaas cobra mensalmente até você cancelar."}</p>
        <Field label="CPF do titular" htmlFor="cpf" hint="Exigido pelo provedor de pagamento. O Eternal não guarda seu CPF.">
          <Input id="cpf" disabled={busy} inputMode="numeric" autoComplete="off" required value={cpf} onChange={(e) => setCpf(e.target.value)} placeholder="000.000.000-00" />
        </Field>
        {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
        <p className="text-xs text-muted-foreground">
          {method === "PIX" ? "Seu CPF é enviado ao Asaas para identificar o pagador. O código Pix será consultado pelo servidor, sem mostrar dados cadastrais nesta tela." : "O cartão é processado na página segura do provedor de pagamento configurado. Os dados do cartão não passam pela Eternal."} Os benefícios são liberados somente após a confirmação recebida pelo servidor.
        </p>
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Preparando cobrança…" : method === "PIX" ? "Gerar Pix na Eternal" : "Ir para o pagamento"}</Button>
        </>}
      </form>
    </div>
  );
}
