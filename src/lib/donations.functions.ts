import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

function validCpf(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (digits.length !== 11 || /^(\d)\1+$/.test(digits)) return false;
  const check = (n: number) => {
    let sum = 0;
    for (let i = 0; i < n; i++) sum += Number(digits[i]) * (n + 1 - i);
    const rem = (sum * 10) % 11;
    return rem === 10 ? 0 : rem;
  };
  return check(9) === Number(digits[9]) && check(10) === Number(digits[10]);
}

const Input = z.object({
  amountCents: z.number().int().min(500).max(1000000),
  cpf: z.string().max(20).refine(validCpf, "CPF inválido"),
  showOnHall: z.boolean(),
  // Reject stale Sandbox forms that described this as a test.
  checkout: z.literal("live-pix"),
});

/** Never grants badges or rewards here: only a verified provider payment confirms a donation. */
export const startDonationCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value) => Input.parse(value))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { asaasConnectionProvider, assertLiveBillingReady, verifyConnectionCustomer } = await import("@/lib/billing/asaas-connection.server");
    const { createDonationCharge } = await import("@/lib/donations/asaas.server");
    assertLiveBillingReady();
    const pending = await db.from("donations").select("id,external_customer_id,created_at")
      .eq("provider", "asaas_live").eq("user_id", context.userId).eq("amount_cents", data.amountCents)
      .eq("status", "pending").maybeSingle();
    if (pending.error) throw pending.error;
    if (pending.data) {
      // Never release a bound row. A payment POST is possible only after binding.
      const cutoff = new Date(Date.now() - 5 * 60_000).toISOString();
      if (pending.data.external_customer_id || pending.data.created_at >= cutoff) {
        throw new Error("Já existe um Pix desse valor. Abra a contribuição pendente no histórico.");
      }
      const released = await db.from("donations").update({ status: "failed" })
        .eq("id", pending.data.id).eq("user_id", context.userId).eq("status", "pending")
        .is("external_customer_id", null).is("external_id", null).lt("created_at", cutoff).select("id").maybeSingle();
      if (released.error || !released.data) throw new Error("A contribuição mudou. Confira o histórico.");
    }

    const since = new Date(Date.now() - 10 * 60000).toISOString();
    const { count, error: countError } = await db.from("donations")
      .select("id", { head: true, count: "exact" })
      .eq("provider", "asaas_live").eq("user_id", context.userId).gte("created_at", since);
    if (countError) throw countError;
    if ((count ?? 0) >= 3) throw new Error("Limite de tentativas atingido. Tente novamente em 10 minutos.");

    // Only this explicit consent changes public display preference. Default is private.
    const { error: preferenceError } = await db.from("supporter_preferences").upsert({
      user_id: context.userId, show_on_hall: data.showOnHall, updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });
    if (preferenceError) throw preferenceError;

    const { data: profile, error: profileError } = await db.from("profiles")
      .select("username,display_name").eq("id", context.userId).single();
    if (profileError) throw profileError;

    const reserved = await db.from("donations").insert({
      provider: "asaas_live", user_id: context.userId, amount_cents: data.amountCents, status: "pending", billing_type: "PIX",
    }).select("id,amount_cents,external_customer_id").single();
    if (reserved.error) {
      if (reserved.error.code === "23505") throw new Error("Este Pix já está sendo preparado. Consulte o histórico.");
      throw new Error("Contribuições indisponíveis. Nenhuma cobrança foi criada.");
    }
    const donation = reserved.data;
    let customerId: string;
    try {
      const stored = await db.from("billing_customers").select("external_customer_id")
        .eq("user_id", context.userId).eq("provider", "asaas").maybeSingle();
      if (stored.error) throw stored.error;
      customerId = stored.data?.external_customer_id ?? await asaasConnectionProvider().createCustomer({
        name: profile.display_name || profile.username, email: String(context.claims["email"] ?? ""),
        cpf: data.cpf, userId: context.userId,
      });
      if (stored.data) await verifyConnectionCustomer(customerId, context.userId, data.cpf);
      else {
        const saved = await db.from("billing_customers").insert({
          user_id: context.userId, provider: "asaas", external_customer_id: customerId,
        });
        if (saved.error) throw saved.error;
      }
      const bound = await db.from("donations").update({ external_customer_id: customerId })
        .eq("id", donation.id).eq("status", "pending").is("external_customer_id", null).select("id").single();
      if (bound.error) throw bound.error;
    } catch {
      const released = await db.from("donations").update({ status: "failed" })
        .eq("id", donation.id).eq("status", "pending").is("external_id", null);
      if (released.error) console.error("Could not release donation reservation");
      throw new Error("Confira o CPF e o cadastro do pagador. Nenhuma cobrança foi criada.");
    }

    // From this point the provider may already have received the POST. Keep the
    // reservation discoverable by its reference, even on timeout or a lost response.
    try {
      const paymentId = await createDonationCharge({ ...donation, external_customer_id: customerId });
      const linked = await db.from("donations").update({ external_id: paymentId })
        .eq("id", donation.id).eq("external_customer_id", customerId).is("external_id", null);
      if (linked.error) throw linked.error;
    } catch {
      throw new Error("Não foi possível verificar a criação do Pix. Consulte a contribuição pendente no histórico antes de tentar novamente.");
    }
    return { kind: "pix" as const, id: donation.id };
  });

export const getDonationPix = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value) => z.object({ donationId: z.string().uuid(), checkOnly: z.boolean() }).parse(value))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { existingDonationPix } = await import("@/lib/donations/asaas.server");
    return existingDonationPix(supabaseAdmin, context.userId, data.donationId, data.checkOnly);
  });
