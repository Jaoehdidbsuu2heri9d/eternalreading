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
  expectedPriceCents: z.number().int().positive(),
});

/** Prepara a assinatura: Pix interno em produção, checkout hospedado para cartão ou testes. Não libera benefícios. */
export const startCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => CheckoutInput.parse(d))
  .handler(async ({ data, context }) => {
    const { userId, claims } = context;
    // A configured production environment must never silently fall back to Sandbox.
    if (process.env["ASAAS_CONNECTION_KEY"] || process.env["ASAAS_CONNECTION_ENV"] === "production" || process.env["ASAAS_LIVE_BILLING_ENABLED"] === "true") {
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
    if (plan.price_cents !== data.expectedPriceCents) throw new Error("O preço do plano mudou. Atualize a página e confira o novo valor.");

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
      return { kind: "sandbox" as const, url, subscriptionId: null };
    } catch (e) {
      const msg = (e as Error).message;
      if (msg === "billing_not_configured") throw new Error("Pagamentos ainda não foram configurados.");
      if (msg === "provider_error") throw new Error("O provedor de pagamento recusou o pedido. Tente novamente.");
      throw e;
    }
  });

/** Cancela somente a assinatura selecionada pelo próprio titular. */
export const cancelSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ subscriptionId: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { getPaymentProvider } = await import("@/lib/billing/provider.server");
    const userId = context.userId;
    const result = await db.from("subscriptions").select("*")
      .eq("id", data.subscriptionId).eq("user_id", userId)
      .in("provider", ["asaas", "asaas_sandbox"])
      .in("status", ["active", "past_due", "pending", "paused", "canceled", "expired"]).maybeSingle();
    if (result.error) throw result.error;
    const s = result.data;
    if (!s) throw new Error("Nenhuma assinatura sua foi encontrada para cancelar.");
    // Idempotent retries after a completed cancellation.
    if (s.cancel_at_period_end && ["canceled", "expired"].includes(s.status)) {
      const synced = await db.rpc("sync_profile_plan", { p_user: userId });
      if (synced.error) throw synced.error;
      return { ok: true };
    }
    if (!["active", "past_due", "pending", "paused"].includes(s.status)) {
      throw new Error("Esta assinatura não está disponível para cancelamento.");
    }

    if (s.provider === "asaas") {
      const { resolveConnectionCancellation, asaasConnectionProvider } = await import("./billing/asaas-connection.server");
      if (!s.external_id && !s.external_customer_id) {
        // A reservation with no bound customer cannot have issued a remote
        // subscription POST. Compare-and-set prevents racing checkout creation.
        if (s.status !== "pending") throw new Error("A tentativa anterior precisa ser conciliada pela equipe antes do cancelamento.");
        const released = await db.from("subscriptions").update({
          status: "expired", cancel_at_period_end: true, canceled_at: new Date().toISOString(),
        }).eq("id", s.id).eq("user_id", userId).eq("provider", "asaas")
          .eq("status", "pending").is("external_id", null).is("external_customer_id", null).select("id").maybeSingle();
        if (released.error) throw released.error;
        if (!released.data) throw new Error("A assinatura está sendo preparada. Consulte novamente antes de cancelar.");
      } else {
        if (!s.external_customer_id) throw new Error("O cadastro do pagador precisa ser conciliado pela equipe.");
        const target = await resolveConnectionCancellation({
          referenceId: s.id, customerId: s.external_customer_id, externalId: s.external_id,
        });
        if (!s.external_id) {
          const linked = await db.from("subscriptions").update({ external_id: target.id })
            .eq("id", s.id).eq("user_id", userId).eq("provider", "asaas")
            .eq("external_customer_id", s.external_customer_id).is("external_id", null);
          if (linked.error) throw linked.error;
        }
        const confirmed = await db.from("subscriptions").select("external_id, external_customer_id")
          .eq("id", s.id).eq("user_id", userId).eq("provider", "asaas").single();
        if (confirmed.error) throw confirmed.error;
        if (confirmed.data.external_id !== target.id || confirmed.data.external_customer_id !== s.external_customer_id) {
          throw new Error("O vínculo mudou durante o cancelamento. Consulte novamente.");
        }
        // Do not release or mark canceled unless Asaas has confirmed the
        // deletion, including deletion already done through its dashboard.
        if (!target.deleted) await asaasConnectionProvider().cancelSubscription(target.id);
        const now = new Date().toISOString();
        const renewal = await db.from("subscriptions").update({ cancel_at_period_end: true, canceled_at: now })
          .eq("id", s.id).eq("user_id", userId).eq("provider", "asaas")
          .eq("external_id", target.id).select("id").single();
        if (renewal.error) throw renewal.error;
        // Evaluate the current paid period in SQL, rather than using a stale
        // snapshot taken before the provider request. A concurrent confirmation
        // also sees cancel_at_period_end=true and cannot restore renewal.
        const paid = await db.from("subscriptions").update({ status: "canceled" })
          .eq("id", s.id).eq("user_id", userId).eq("provider", "asaas")
          .eq("external_id", target.id).eq("cancel_at_period_end", true).gt("current_period_end", now);
        if (paid.error) throw paid.error;
        const unpaid = await db.from("subscriptions").update({ status: "expired" })
          .eq("id", s.id).eq("user_id", userId).eq("provider", "asaas")
          .eq("external_id", target.id).eq("cancel_at_period_end", true)
          .or(`current_period_end.is.null,current_period_end.lte.${now}`);
        if (unpaid.error) throw unpaid.error;
      }
    } else {
      const provider = await getPaymentProvider();
      if (provider.name !== s.provider) throw new Error("Esta assinatura é de Sandbox. O ambiente de testes precisa estar conectado para cancelá-la.");
      if (s.external_id) await provider.cancelSubscription(s.external_id);
      const paid = s.current_period_end && s.current_period_end > new Date().toISOString();
      const updated = await db.from("subscriptions").update({
        status: paid ? "canceled" : "expired", cancel_at_period_end: true, canceled_at: new Date().toISOString(),
      }).eq("id", s.id).eq("user_id", userId).eq("provider", s.provider);
      if (updated.error) throw updated.error;
    }
    const synced = await db.rpc("sync_profile_plan", { p_user: userId });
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


/** Fetch only the authenticated owner's existing Pix, not a new charge. */
export const getSubscriptionPix = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(d => z.object({ subscriptionId: z.string().uuid(), paymentId: z.string().regex(/^pay_[A-Za-z0-9_]+$/).max(100).optional() }).parse(d))
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getExistingSubscriptionPix } = await import("./billing/pix-checkout.server");
    return getExistingSubscriptionPix(supabaseAdmin, context.userId, data.subscriptionId, data.paymentId);
  });

export const checkSubscriptionPix = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(d => z.object({ subscriptionId: z.string().uuid(), paymentId: z.string().regex(/^pay_[A-Za-z0-9_]+$/).max(100) }).parse(d))
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { checkExistingSubscriptionPix } = await import("./billing/pix-checkout.server");
    return checkExistingSubscriptionPix(supabaseAdmin, context.userId, data.subscriptionId, data.paymentId);
  });
