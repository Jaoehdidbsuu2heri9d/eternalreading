import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  CalendarClock,
  Check,
  CreditCard,
  History,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/common/EButton";
import { Badge } from "@/components/common/EBadge";
import { PageHeader } from "@/components/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { useProfile, useSession } from "@/hooks/useAuth";
import { cancelSubscription, checkSubscriptionPayment } from "@/lib/billing.functions";
import { PixPaymentDialog } from "@/components/billing/PixPaymentDialog";
import { METHOD_LABEL, PAYMENT_STATUS_LABEL, SUB_STATUS_LABEL, formatBRL, subscriptionInvoiceAction } from "@/lib/billing-ui";
import { formatDate } from "@/lib/format";
import { PLAN_LABEL } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/assinatura")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Minha assinatura — Eternal" },
      { name: "description", content: "Gerencie seu plano, benefícios, renovação e histórico da Eternal." },
      { property: "og:title", content: "Minha assinatura — Eternal" },
      { property: "og:description", content: "Gerencie sua assinatura Eternal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MySubscriptionPage,
});

type SubscriptionRow = {
  id: string;
  plan: "free" | "eternal" | "eternal_sunshine";
  status: string;
  provider: string;
  billing_type: string | null;
  current_period_end: string | null;
  next_due_date: string | null;
  cancel_at_period_end: boolean;
  ends_at: string | null;
  created_at: string;
};

type PaymentRow = {
  id: string;
  subscription_id: string | null;
  external_id: string;
  provider: string;
  amount_cents: number;
  status: string;
  billing_type: string | null;
  due_date: string | null;
  paid_at: string | null;
  invoice_url: string | null;
  created_at: string;
};

function InvoiceAction({ payment, subscriptions, onPix }: { payment: PaymentRow; subscriptions: SubscriptionRow[]; onPix: (subscriptionId: string, paymentId: string) => void }) {
  if (payment.paid_at) return <>{formatDate(payment.paid_at)}</>;
  const action = subscriptionInvoiceAction(payment, subscriptions);
  if (action.kind === "pix") return <Button type="button" variant="outline" className="min-h-11 max-w-full whitespace-normal px-3" onClick={() => onPix(action.subscriptionId, action.paymentId)}>Ver QR Code Pix</Button>;
  if (action.kind === "hosted") return <a href={action.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary hover:underline">{action.sandbox ? "Abrir cobrança de teste" : "Abrir pagamento no cartão"} <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden/></a>;
  return <span className="text-muted-foreground">—</span>;
}

function providerLabel(provider: string) {
  if (provider === "manual") return "Concedido pela equipe";
  if (provider === "asaas_sandbox") return "Asaas · ambiente de testes";
  if (provider === "asaas") return "Asaas";
  return provider;
}

/** Exibe apenas o estado confirmado no perfil e no registro de assinatura. */
function MySubscriptionPage() {
  const { user } = useSession();
  const { data: profile, isLoading: profileLoading } = useProfile(user);
  const queryClient = useQueryClient();
  const cancel = useServerFn(cancelSubscription);
  const checkPayment = useServerFn(checkSubscriptionPayment);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [pix, setPix] = useState<{ subscriptionId: string; userId: string; paymentId: string | null } | null>(null);
  const openPix = (subscriptionId: string, paymentId: string | null = null) => { if (user) setPix({ subscriptionId, userId: user.id, paymentId }); };
  const [message, setMessage] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const data = useQuery({
    queryKey: ["my-subscription", user?.id],
    enabled: !!user,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const [subscriptions, payments, plans] = await Promise.all([
        supabase
          .from("subscriptions")
          .select("id, plan, status, provider, billing_type, current_period_end, next_due_date, cancel_at_period_end, ends_at, created_at")
          .eq("user_id", user!.id)
          .order("created_at", { ascending: false })
          .limit(10),
        supabase
          .from("payments")
          .select("id, subscription_id, external_id, provider, amount_cents, status, billing_type, due_date, paid_at, invoice_url, created_at")
          .eq("user_id", user!.id)
          .order("created_at", { ascending: false })
          .limit(20),
        supabase.from("subscription_plans").select("id, name, perks, price_label, tagline"),
      ]);

      if (subscriptions.error) throw subscriptions.error;
      if (payments.error) throw payments.error;
      if (plans.error) throw plans.error;

      return {
        subscriptions: (subscriptions.data ?? []) as SubscriptionRow[],
        payments: (payments.data ?? []) as PaymentRow[],
        plans: plans.data ?? [],
      };
    },
  });

  const doCancel = useMutation({
    mutationFn: (subscriptionId: string) => cancel({ data: { subscriptionId } }),
    onSuccess: async () => {
      setConfirm(null);
      setMessage({ kind: "success", text: "Assinatura cancelada. Seus benefícios já pagos permanecem até o fim do período válido." });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["my-subscription", user?.id] }),
        queryClient.invalidateQueries({ queryKey: ["profile", user?.id] }),
      ]);
    },
    onError: (error: Error) => {
      setMessage({ kind: "error", text: error.message || "Não foi possível cancelar a renovação." });
    },
  });

  const checkPaid = useMutation({
    mutationFn: () => checkPayment(),
    onSuccess: async () => {
      setMessage({ kind: "success", text: "Consulta concluída. Os benefícios só mudam se o Asaas confirmar o pagamento." });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["my-subscription", user?.id] }),
        queryClient.invalidateQueries({ queryKey: ["profile", user?.id] }),
      ]);
    },
    onError: (error: Error) => setMessage({ kind: "error", text: error.message }),
  });
  const subscriptions = data.data?.subscriptions ?? [];
  const profilePlan = profile?.plan ?? "free";
  const relevantStatuses = ["active", "past_due", "pending", "canceled", "trialing", "paused"];
  const current = subscriptions.find((subscription) =>
    subscription.plan === profilePlan && relevantStatuses.includes(subscription.status)
  ) ?? subscriptions.find((subscription) => relevantStatuses.includes(subscription.status)) ?? null;
  const currentPlanData = data.data?.plans.find((item) => item.id === profilePlan);
  const perks = currentPlanData?.perks ?? [];
  const periodEnd = current?.current_period_end ?? current?.ends_at;
  const canCancel = !!current && ["asaas", "asaas_sandbox"].includes(current.provider) &&
    ["active", "past_due", "pending", "paused"].includes(current.status);
  const cancelTarget = subscriptions.find(subscription => subscription.id === confirm);
  const pixSubscription = subscriptions.find(sub => sub.provider === "asaas" && sub.billing_type === "PIX" && !sub.cancel_at_period_end && ["pending", "past_due", "active"].includes(sub.status));
  const pending = current?.status === "pending";
  const active = current?.status === "active" || current?.status === "trialing";

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 pb-28 sm:px-6 sm:py-9">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <PageHeader title="Minha assinatura" subtitle="Tudo sobre seu plano, benefícios, pagamentos e renovação em um só lugar." />
        <div className="flex flex-wrap gap-2">
        <Link to="/imortais" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-violet-300/25 bg-violet-500/10 px-3 py-2 text-sm font-semibold text-violet-100 transition hover:bg-violet-500/20">
          <Sparkles className="h-4 w-4" aria-hidden /> Salão dos Imortais
        </Link>
        <Link to="/planos" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm font-semibold transition hover:border-primary/40 hover:bg-primary/5">
          Ver planos <ArrowUpRight className="h-4 w-4" aria-hidden />
        </Link>
        </div>
      </div>

      {message && (
        <div
          role={message.kind === "error" ? "alert" : "status"}
          className={message.kind === "error"
            ? "mb-5 flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm"
            : "mb-5 flex items-start gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-400/5 p-4 text-sm"}
        >
          {message.kind === "error"
            ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden />
            : <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden />}
          <p className="min-w-0 flex-1">{message.text}</p>
          <button type="button" className="rounded-lg px-2 py-1 text-xs text-muted-foreground hover:text-foreground" onClick={() => setMessage(null)}>Fechar</button>
        </div>
      )}

      {data.isLoading || profileLoading ? (
        <div className="grid gap-4 lg:grid-cols-[1.2fr_.8fr]">
          <div className="h-64 animate-pulse rounded-3xl border border-border bg-card" />
          <div className="h-64 animate-pulse rounded-3xl border border-border bg-card" />
        </div>
      ) : data.isError ? (
        <section role="alert" className="rounded-3xl border border-destructive/25 bg-card p-7 text-center">
          <AlertCircle className="mx-auto h-9 w-9 text-destructive" aria-hidden />
          <h2 className="mt-3 text-lg font-bold">Não foi possível carregar sua assinatura</h2>
          <p className="mt-2 text-sm text-muted-foreground">Seus benefícios não foram alterados. Tente atualizar as informações.</p>
          <Button className="mt-4" variant="secondary" onClick={() => void data.refetch()}>
            <RefreshCw className="mr-2 h-4 w-4" aria-hidden /> Tentar novamente
          </Button>
        </section>
      ) : (
        <>
          <section className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(270px,.8fr)]">
            <article className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-[#20152e] via-[#171321] to-[#111a24] p-5 sm:p-7">
              <div aria-hidden className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-violet-500/15 blur-3xl" />
              <div aria-hidden className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-fuchsia-500/10 blur-3xl" />
              <div className="relative">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.16em] text-primary">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden /> Plano da sua conta
                  </span>
                  {current && <Badge tone={active ? "success" : current.status === "past_due" ? "default" : "muted"}>{SUB_STATUS_LABEL[current.status] ?? current.status}</Badge>}
                </div>
                <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">{PLAN_LABEL[profilePlan]}</h1>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/65">
                  {profilePlan === "free"
                    ? "Você faz parte da Eternal. A leitura continua gratuita; escolha um plano para desbloquear benefícios extras e apoiar a comunidade."
                    : "Seu plano premium está vinculado à confirmação do provedor. Os benefícios permanecem sincronizados com o período válido."}
                </p>

                {pending && (
                  <p className="mt-4 inline-flex items-center gap-2 rounded-xl border border-amber-300/20 bg-amber-300/10 px-3 py-2 text-xs font-semibold text-amber-100">
                    <CalendarClock className="h-4 w-4" aria-hidden /> Aguardando confirmação do pagamento
                  </p>
                )}
                {periodEnd && (
                  <p className="mt-4 text-xs text-white/65">
                    {current?.status === "canceled" || current?.cancel_at_period_end ? "Benefícios disponíveis até" : "Próxima renovação prevista"}:{" "}
                    <strong className="text-white">{formatDate(periodEnd)}</strong>
                  </p>
                )}
                {current?.next_due_date && !current.cancel_at_period_end && current.status !== "canceled" && (
                  <p className="mt-1 text-xs text-white/65">Próximo vencimento: <strong className="text-white">{formatDate(current.next_due_date)}</strong></p>
                )}
                {current?.billing_type && <p className="mt-1 text-xs text-white/65">Pagamento por {METHOD_LABEL[current.billing_type] ?? current.billing_type}</p>}
                {current?.provider === "manual" && (
                  <p className="mt-3 inline-flex rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-white/70">
                    Plano concedido pela equipe Eternal.
                  </p>
                )}
                {current && current.provider !== "manual" && (
                  <p className="mt-3 text-[11px] text-white/45">Processamento: {providerLabel(current.provider)}</p>
                )}
                <div className="mt-6 flex flex-wrap gap-2">
                  {profilePlan === "free" ? (
                    <Link to="/planos" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground transition hover:brightness-110">
                      Conhecer os planos
                    </Link>
                  ) : (
                    <Link to="/planos" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10">
                      Comparar planos
                    </Link>
                  )}
                  {pixSubscription && user && <Button type="button" onClick={() => openPix(pixSubscription.id)}>Pagar com Pix</Button>}
                  {current?.provider === "asaas" && ["pending", "past_due", "paused"].includes(current.status) && (
                    <Button variant="secondary" disabled={checkPaid.isPending} onClick={() => checkPaid.mutate()}>
                      {checkPaid.isPending ? "Consultando…" : "Já paguei — verificar"}
                    </Button>
                  )}
                  {canCancel && !confirm && (
                    <Button variant="ghost" className="text-white hover:bg-white/10 hover:text-white" onClick={() => current && setConfirm(current.id)}>
                      {pending ? "Cancelar tentativa pendente" : "Cancelar renovação"}
                    </Button>
                  )}
                </div>
                {cancelTarget && (
                  <div className="mt-4 rounded-2xl border border-amber-300/25 bg-amber-300/10 p-4">
                    <p className="text-sm font-semibold text-amber-50">Cancelar {PLAN_LABEL[cancelTarget.plan]}?</p>
                    <p className="mt-1 text-xs leading-relaxed text-white/65">O cancelamento encerra a renovação desta assinatura e remove cobranças pendentes ou vencidas vinculadas a ela. Pagamentos já realizados não são estornados automaticamente; os benefícios pagos permanecem até o fim do período válido.</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button variant="danger" size="sm" disabled={doCancel.isPending} onClick={() => doCancel.mutate(cancelTarget.id)}>
                        {doCancel.isPending ? "Cancelando…" : "Confirmar cancelamento"}
                      </Button>
                      <Button variant="ghost" size="sm" disabled={doCancel.isPending} className="text-white hover:bg-white/10 hover:text-white" onClick={() => setConfirm(null)}>Manter assinatura</Button>
                    </div>
                  </div>
                )}
              </div>
            </article>

            <aside className="rounded-3xl border border-border bg-card p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/10 text-primary"><ShieldCheck className="h-5 w-5" aria-hidden /></span>
                <div>
                  <h2 className="font-bold">Benefícios do plano</h2>
                  <p className="text-xs text-muted-foreground">Vantagens ativas na sua conta</p>
                </div>
              </div>
              {perks.length ? (
                <ul className="mt-5 space-y-3">
                  {perks.map((perk: string) => (
                    <li key={perk} className="flex items-start gap-2 text-sm">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-5 rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                  Este plano não possui benefícios adicionais cadastrados.
                </p>
              )}
              <div className="mt-5 rounded-2xl border border-border bg-background/40 p-3">
                <p className="flex items-center gap-2 text-xs font-semibold"><Check className="h-4 w-4 text-emerald-300" aria-hidden /> Leitura sempre liberada</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Os planos premium não bloqueiam capítulos nem removem seu acesso à biblioteca.</p>
              </div>
            </aside>
          </section>

          <section className="mt-7 rounded-3xl border border-border bg-card p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary"><History className="h-5 w-5" aria-hidden /></span>
              <div>
                <h2 className="font-bold">Histórico de pagamentos</h2>
                <p className="text-xs text-muted-foreground">Cobranças registradas pelo provedor.</p>
              </div>
            </div>
            {(data.data?.payments ?? []).length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-6 text-center">
                <Wallet className="mx-auto h-7 w-7 text-muted-foreground" aria-hidden />
                <p className="mt-2 text-sm font-semibold">Nenhum pagamento registrado</p>
                <p className="mt-1 text-xs text-muted-foreground">Quando houver uma cobrança, ela aparecerá aqui.</p>
              </div>
            ) : (
              <>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[620px] text-left text-sm">
                    <thead className="text-xs text-muted-foreground">
                      <tr>
                        <th className="px-3 py-3 font-semibold">Vencimento</th>
                        <th className="px-3 py-3 font-semibold">Valor</th>
                        <th className="px-3 py-3 font-semibold">Forma</th>
                        <th className="px-3 py-3 font-semibold">Status</th>
                        <th className="px-3 py-3 font-semibold">Comprovante</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.data!.payments.map((payment) => (
                        <tr key={payment.id} className="border-t border-border/70">
                          <td className="px-3 py-3">{payment.due_date ? formatDate(payment.due_date) : "—"}</td>
                          <td className="px-3 py-3 font-semibold tabular-nums">{formatBRL(payment.amount_cents)}</td>
                          <td className="px-3 py-3">{METHOD_LABEL[payment.billing_type ?? "UNDEFINED"] ?? payment.billing_type ?? "—"}</td>
                          <td className="px-3 py-3">{PAYMENT_STATUS_LABEL[payment.status] ?? payment.status}</td>
                          <td className="px-3 py-3">
                            <InvoiceAction payment={payment} subscriptions={subscriptions} onPix={openPix}/>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <ul className="space-y-3 md:hidden">
                  {data.data!.payments.map((payment) => (
                    <li key={payment.id} className="rounded-2xl border border-border bg-background/35 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold tabular-nums">{formatBRL(payment.amount_cents)}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {payment.due_date ? "Vencimento " + formatDate(payment.due_date) : "Data de vencimento indisponível"}
                          </p>
                        </div>
                        <Badge tone={payment.paid_at ? "success" : payment.status === "OVERDUE" ? "default" : "muted"}>{PAYMENT_STATUS_LABEL[payment.status] ?? payment.status}</Badge>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span>{METHOD_LABEL[payment.billing_type ?? "UNDEFINED"] ?? payment.billing_type ?? "Forma não informada"}</span>
                        {!payment.paid_at && <InvoiceAction payment={payment} subscriptions={subscriptions} onPix={openPix}/>}
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <section className="mt-4 flex flex-wrap items-start gap-3 rounded-2xl border border-border bg-card/60 p-4">
            <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold">Transparência sobre sua assinatura</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                A confirmação do pagamento é recebida pelo servidor. Uma tentativa de checkout ou uma tela de pagamento aberta não ativa benefícios por conta própria. Caso o status demore a atualizar, esta página consulta as informações novamente ao retornar.
              </p>
            </div>
          </section>
        </>
      )}
      {pix && user?.id === pix.userId && <PixPaymentDialog key={pix.subscriptionId + ":" + (pix.paymentId ?? "oldest")} subscriptionId={pix.subscriptionId} paymentId={pix.paymentId} userId={pix.userId} onClose={() => setPix(null)}/>}
    </main>
  );
}
