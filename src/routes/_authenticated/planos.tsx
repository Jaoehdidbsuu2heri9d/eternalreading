import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { PixPaymentDialog } from "@/components/billing/PixPaymentDialog";

import { Button } from "@/components/common/EButton";
import { Field, Input } from "@/components/common/EInput";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PlansExperience } from "@/components/premium/PlansExperience";
import { getPremiumAvailability } from "@/lib/premium.functions";
import { supabase } from "@/integrations/supabase/client";
import { useProfile, useSession } from "@/hooks/useAuth";
import { startCheckout } from "@/lib/billing.functions";
import { subscriptionCheckoutDestination } from "@/lib/billing-ui";

export const Route = createFileRoute("/_authenticated/planos")({
  staticData: { sitemap: false },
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
  const getAvailability = useServerFn(getPremiumAvailability);
  const availability = useQuery({
    queryKey: ["premium-availability", user?.id],
    queryFn: () => getAvailability(),
    enabled: !!user,
    staleTime: 60_000,
    retry: 1,
  });
  const plans = useQuery({
    queryKey: ["plans"],
    queryFn: async () => {
      const { data, error } = await supabase.from("subscription_plans").select("*").order("sort");
      if (error) throw error;
      return data ?? [];
    },
  });

  return <>
    <PlansExperience plans={plans.data ?? []} currentPlan={profile?.plan}
      loading={plans.isLoading} error={plans.isError ? "Os planos não carregaram" : null}
      premiumReady={availability.data?.available === true}
      allowances={availability.data?.available ? availability.data.allowances : null}
      onRetry={() => void plans.refetch()} onChoose={setChosen} />
    {chosen && user && <CheckoutDialog key={user.id} plan={chosen} onClose={() => setChosen(null)} onPix={subscriptionId => { setChosen(null); setPix({ subscriptionId, userId: user.id }); }} />}
    {pix && user?.id === pix.userId && <PixPaymentDialog key={pix.subscriptionId} subscriptionId={pix.subscriptionId} userId={pix.userId} onClose={() => setPix(null)} />}
  </>;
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
    <Dialog open onOpenChange={open => { if (!open && !busy) onClose(); }}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl p-5 sm:p-6" onEscapeKeyDown={event => { if (busy) event.preventDefault(); }} onInteractOutside={event => { if (busy) event.preventDefault(); }}>
      <form onSubmit={submit} className="space-y-4">
        <DialogHeader className="pr-7 text-left">
          <DialogTitle className="text-xl">Assinar {plan.name}</DialogTitle>
          <DialogDescription>{plan.price} • renovação mensal, cancele quando quiser.</DialogDescription>
        </DialogHeader>
        {hosted ? <div className="space-y-3"><p className="text-sm text-muted-foreground">{hosted.sandbox ? "Ambiente de testes. Esta cobrança não é um pagamento real." : "Abra o pagamento seguro do cartão no Asaas em uma nova aba. Sua assinatura só será ativada após a confirmação."}</p><a href={hosted.url} target="_blank" rel="noopener noreferrer" className="gradient-eternal flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-primary-foreground">{hosted.sandbox ? "Abrir teste no Asaas" : "Abrir cartão no Asaas"} <ArrowUpRight className="h-4 w-4" aria-hidden/></a><Link to="/assinatura" className="block py-2 text-center text-sm font-medium">Minha assinatura</Link></div> : <>
        <fieldset disabled={busy} className="space-y-2">
          <legend className="text-sm font-medium">Forma de pagamento</legend>
          <div className="grid grid-cols-2 gap-2">
            {(["PIX", "CREDIT_CARD"] as const).map((m) => (
              <button key={m} type="button" aria-pressed={method === m} onClick={() => setMethod(m)}
                className={`min-h-11 rounded-xl px-3 py-2 text-sm font-medium ${method === m ? "gradient-eternal text-primary-foreground" : "bg-surface-2 text-muted-foreground"}`}>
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
      </DialogContent>
    </Dialog>
  );
}
