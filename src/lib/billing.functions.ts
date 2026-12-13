/** Ações de assinatura chamadas pelo site (sempre como o usuário logado). */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

function validCpf(raw: string) {
  const c = raw.replace(/\D/g, "");
  if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
  const dv = (n: number) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += Number(c[i]) * (n + 1 - i);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(9) === Number(c[9]) && dv(10) === Number(c[10]);
}

const CheckoutInput = z.object({
  plan: z.enum(["eternal", "eternal_sunshine"]),
  method: z.enum(["PIX", "CREDIT_CARD"]),
  cpf: z.string().max(20).refine(validCpf, "CPF inválido"),
});

/** Cria a assinatura no provedor e devolve o link do checkout seguro. Não libera nada. */
export const startCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => CheckoutInput.parse(d))
  .handler(async ({ data, context }) => {
    const { userId, claims } = context;
    if (process.env["ASAAS_CONNECTION_KEY"]) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { productionCheckout } = await import("./billing/production-checkout.server");
      return productionCheckout(supabaseAdmin, userId, String(claims["email"] ?? ""), data);
    }
    const billingEnvironment = process.env["ASAAS_ENV"] ?? "sandbox";
    if (billingEnvironment !== "sandbox" && billingEnvironment !== "production") {
      throw new Error("O ambiente de pagamento está configurado incorretamente.");
    }
    if (billingEnvironment === "production") {
      if (process.env["ASAAS_LIVE_BILLING_ENABLED"] !== "true") throw new Error("As assinaturas reais ainda não foram liberadas.");
      throw new Error("Vincule a conexão Asaas de produção para usar o checkout verificado.");
    }
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { getPaymentProvider } = await import("@/lib/billing/provider.server");
    const provider = await getPaymentProvider();

    const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { count } = await db.from("subscriptions").select("id", { count: "exact", head: true })
      .eq("user_id", userId).eq("provider", provider.name).gte("created_at", since);
    if ((count ?? 0) >= 3) throw new Error("Muitas tentativas. Aguarde alguns minutos.");

    const { data: plan } = await db.from("subscription_plans").select("id, name, price_cents").eq("id", data.plan).single();
    if (!plan?.price_cents) throw new Error("Plano indisponível.");

    const { data: active } = await db.from("subscriptions").select("id, plan, status, external_id")
      .eq("user_id", userId).eq("provider", provider.name).in("status", ["active", "pending", "past_due"]);
    if (active?.some((s) => s.plan === data.plan && s.status === "active")) throw new Error("Você já tem este plano.");
    // checkouts pendentes antigos são descartados
    for (const s of active?.filter((s) => s.status === "pending") ?? []) {
      if (s.external_id) await provider.cancelSubscription(s.external_id).catch(() => undefined);
      await db.from("subscriptions").update({ status: "expired" }).eq("id", s.id);
    }

    const { data: prof } = await db.from("profiles").select("username, display_name").eq("id", userId).single();
    const { data: cust } = await db.from("billing_customers").select("external_customer_id")
      .eq("user_id", userId).eq("provider", provider.name).maybeSingle();
    let customerId = cust?.external_customer_id;
    try {
      if (!customerId) {
        customerId = await provider.createCustomer({
          name: prof?.display_name || prof?.username || "Membro Eternal",
          email: String(claims["email"] ?? ""), cpf: data.cpf.replace(/\D/g, ""), userId,
        });
        await db.from("billing_customers").insert({ user_id: userId, provider: provider.name, external_customer_id: customerId });
      }
      const sub = await provider.createSubscription({
        customerId, amountCents: plan.price_cents, method: data.method, description: `Eternal — ${plan.name} (mensal)`, userId,
      });
      await db.from("subscriptions").insert({
        user_id: userId, plan: data.plan, status: "pending", provider: provider.name,
        external_id: sub.externalId, external_customer_id: customerId, billing_type: data.method,
      });
      const url = await provider.firstInvoiceUrl(sub.externalId);
      if (!url) throw new Error("provider_error");
      return { url };
    } catch (e) {
      const msg = (e as Error).message;
      if (msg === "billing_not_configured") throw new Error("Pagamentos ainda não foram configurados.");
      if (msg === "provider_error") throw new Error("O provedor de pagamento recusou o pedido. Tente novamente.");
      throw e;
    }
  });

/** Cancela a renovação. Benefícios ficam até o fim do período pago. */
export const cancelSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { getPaymentProvider } = await import("@/lib/billing/provider.server");
    const provider = await getPaymentProvider();
    const { data: subs } = await db.from("subscriptions").select("*")
      .eq("user_id", context.userId).eq("provider", provider.name).in("status", ["active", "past_due", "pending"]);
    if (!subs?.length) throw new Error("Nenhuma assinatura para cancelar.");
    for (const s of subs) {
      if (s.provider === "asaas" && !s.external_id) {
        // Do not cancel a reservation once a customer is bound: a remote POST
        // may already be in flight. The compare-and-set also protects a racing
        // checkout (it must bind its customer while status is pending).
        if (s.external_customer_id || s.status !== "pending") {
          throw new Error("A tentativa anterior precisa ser conciliada pela equipe antes do cancelamento.");
        }
        const released = await db.from("subscriptions").update({
          status: "expired", cancel_at_period_end: true, canceled_at: new Date().toISOString(),
        }).eq("id", s.id).eq("user_id", context.userId).eq("provider", "asaas")
          .eq("status", "pending").is("external_id", null).is("external_customer_id", null).select("id").maybeSingle();
        if (released.error) throw released.error;
        if (!released.data) throw new Error("A assinatura está sendo preparada. Consulte novamente antes de cancelar.");
        continue;
      }
      if (s.external_id) await provider.cancelSubscription(s.external_id);
      const paid = s.current_period_end && s.current_period_end > new Date().toISOString();
      const updated = await db.from("subscriptions").update({
        status: paid ? "canceled" : "expired", cancel_at_period_end: true, canceled_at: new Date().toISOString(),
      }).eq("id", s.id);
      if (updated.error) throw updated.error;
    }
    const synced = await db.rpc("sync_profile_plan", { p_user: context.userId });
    if (synced.error) throw synced.error;
    return { ok: true };
  });

/** One explicit check by the account owner; no provider polling on every page refresh. */
export const checkSubscriptionPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { asaasConnectionCall, confirmConnectionPayment } = await import("./billing/asaas-connection.server");
    const subscriptions = await db.from("subscriptions").select("id, external_id, status").eq("user_id", context.userId).eq("provider", "asaas").in("status", ["pending", "past_due", "paused"]);
    if (subscriptions.error) throw subscriptions.error;
    for (const sub of subscriptions.data) {
      if (!sub.external_id) continue;
      const payments = await asaasConnectionCall<{ data: { id: string; status: string }[] }>(`subscriptions/${encodeURIComponent(sub.external_id)}/payments?limit=100`);
      for (const payment of payments.data) {
        if (["RECEIVED", "CONFIRMED", "RECEIVED_IN_CASH", "AWAITING_CHARGEBACK_REVERSAL", "REFUNDED", "CHARGEBACK_REQUESTED", "CHARGEBACK_DISPUTE"].includes(payment.status)) {
          await confirmConnectionPayment(db, payment.id);
        }
      }
    }
    return { ok: true };
  });
