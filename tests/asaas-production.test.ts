import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { asaasConnectionCall, resolveConnectionCancellation, assertRemoteSubscription, matchesSubscriptionBillingType, assertCustomerOwner, assertVerifiedPayment, safeAsaasInvoice, validConnectionWebhookToken, paymentSchema } from "../src/lib/billing/asaas-connection.server";

import { productionCheckout } from "../src/lib/billing/production-checkout.server";

const expected = { subscriptionId: "sub_test", customerId: "cus_owner", priceCents: 500, billingType: "PIX" };
const paid = paymentSchema.parse({ id: "pay_test", subscription: "sub_test", customer: "cus_owner", status: "RECEIVED", value: 5, originalValue: null, dueDate: "2026-12-13", billingType: "PIX", invoiceUrl: "https://www.asaas.com/i/test" });

test("only production invoice hosts and HTTPS are accepted", () => {
  expect(safeAsaasInvoice("https://www.asaas.com/i/test")).toBe("https://www.asaas.com/i/test");
  for (const url of ["https://sandbox.asaas.com/i/test", "https://api-sandbox.asaas.com/i/test", "https://asaas.com.evil.test/i/test", "http://www.asaas.com/i/test", "https://user:pass@www.asaas.com/i/test"]) {
    expect(() => safeAsaasInvoice(url)).toThrow();
  }
});
test("webhook token cannot be an API key or a short or whitespace-containing value", () => {
  expect(validConnectionWebhookToken("abc")).toBe(false);
  expect(validConnectionWebhookToken("$aact_prod_" + "a".repeat(50))).toBe(false);
  expect(validConnectionWebhookToken("a".repeat(32) + " ")).toBe(false);
  expect(validConnectionWebhookToken("b".repeat(64))).toBe(true);
});
test("a CPF match alone cannot transfer ownership of a remote customer", () => {
  const customer = { id: "cus_owner", cpfCnpj: "12345678909", externalReference: "reader-a" };
  expect(() => assertCustomerOwner(customer, "reader-a", "123.456.789-09")).not.toThrow();
  expect(() => assertCustomerOwner(customer, "reader-b", "123.456.789-09")).toThrow();
  expect(() => assertCustomerOwner(customer, "reader-a", "00000000000")).toThrow();
});
test("confirmed payment must match subscription, customer, method, price and production invoice", () => {
  expect(() => assertVerifiedPayment(paid, expected)).not.toThrow();
  expect(() => assertVerifiedPayment({ ...paid, value: 5.5, originalValue: 5 }, expected)).not.toThrow();
  for (const patch of [{ value: 1 }, { value: 1, originalValue: 5 }, { customer: "other" }, { subscription: "other" }, { billingType: "CREDIT_CARD" }, { invoiceUrl: null }, { invoiceUrl: "https://sandbox.asaas.com/i/test" }]) {
    expect(() => assertVerifiedPayment({ ...paid, ...patch }, expected)).toThrow();
  }
});

test("gateway works with older Workers and never follows redirects carrying secrets", async () => {
  const savedFetch = globalThis.fetch;
  const names = ["ASAAS_CONNECTION_ENV", "ASAAS_CONNECTION_KEY", "LOVABLE_API_KEY"] as const;
  const old = names.map(name => process.env[name]);
  let requests = 0;
  let status = 200;
  try {
    process.env.ASAAS_CONNECTION_ENV = "production";
    process.env.ASAAS_CONNECTION_KEY = "test-connection-only";
    process.env.LOVABLE_API_KEY = "test-token-only";
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      requests++;
      expect(String(url)).toBe("https://connector-gateway.lovable.dev/asaas/customers");
      expect(init?.redirect).toBe("manual");
      if (status >= 300) return new Response(null, { status, headers: { Location: "https://untrusted.example/" } });
      return Response.json({ data: [] });
    }) as typeof fetch;
    expect(await asaasConnectionCall("customers")).toEqual({ data: [] });
    for (status of [301, 302, 303, 307, 308]) {
      await expect(asaasConnectionCall("customers", { method: "POST", body: { fixture: true } })).rejects.toThrow("redirecionamento inesperado");
    }
    expect(requests).toBe(6);
  } finally {
    globalThis.fetch = savedFetch;
    names.forEach((name, index) => {
      const previous = old[index];
      if (previous === undefined) delete process.env[name];
      else process.env[name] = previous;
    });
  }
});
test("checkout recovers only stale or failed unbound reservations and never drops uncertain charges", () => {
  const source = readFileSync("src/lib/billing/production-checkout.server.ts", "utf8");
  const cancel = readFileSync("src/lib/billing.functions.ts", "utf8");
  expect(source).toContain('pending && !pending.external_id && !pending.external_customer_id');
  expect(source).toContain('.lt("created_at", cutoff).select("id").maybeSingle()');
  expect(source).toContain('.eq("status", "pending").is("external_id", null).is("external_customer_id", null)');
  expect(source.indexOf('const bound =')).toBeLessThan(source.indexOf('await provider.createSubscription'));
  expect(source.indexOf('} catch (error) {')).toBeLessThan(source.indexOf('await provider.createSubscription'));
  expect(cancel).toContain('if (!s.external_id && !s.external_customer_id)');
  expect(cancel).toContain('if (!target.deleted) await asaasConnectionProvider().cancelSubscription(target.id)');
  expect(cancel).toContain('.eq("id", data.subscriptionId).eq("user_id", userId)');
  expect(cancel).toContain('.is("external_id", null).is("external_customer_id", null).select("id").maybeSingle()');
});

const recurringPixInvoice = {
  id: "sub_existing", customer: "cus_owner", externalReference: "reservation-fixture",
  value: 5, billingType: "BOLETO", cycle: "MONTHLY", deleted: false,
};
test("conventional monthly Pix accepts Asaas boleto invoices without accepting other methods", () => {
  expect(matchesSubscriptionBillingType("PIX", "PIX")).toBe(true);
  expect(matchesSubscriptionBillingType("PIX", "BOLETO")).toBe(true);
  expect(matchesSubscriptionBillingType("CREDIT_CARD", "CREDIT_CARD")).toBe(true);
  for (const actual of ["CREDIT_CARD", "UNDEFINED", "DEBIT_CARD", "", null, undefined]) {
    expect(matchesSubscriptionBillingType("PIX", actual)).toBe(false);
  }
  for (const actual of ["PIX", "BOLETO", "UNDEFINED", null]) {
    expect(matchesSubscriptionBillingType("CREDIT_CARD", actual)).toBe(false);
  }
  expect(matchesSubscriptionBillingType(null, null)).toBe(false);
  expect(() => assertRemoteSubscription(recurringPixInvoice, "sub_existing", "reservation-fixture", "cus_owner", 500, "PIX")).not.toThrow();
  expect(() => assertVerifiedPayment({ ...paid, billingType: "BOLETO" }, expected)).not.toThrow();
  expect(() => assertVerifiedPayment({ ...paid, billingType: "BOLETO", value: 1 }, expected)).toThrow();
  expect(() => assertVerifiedPayment({ ...paid, billingType: "BOLETO", customer: "other" }, expected)).toThrow();
  expect(() => assertVerifiedPayment({ ...paid, billingType: "BOLETO" }, { ...expected, billingType: "CREDIT_CARD" })).toThrow();
});
test("remote Pix boleto compatibility does not weaken identity, price or cycle checks", () => {
  const check = (patch: Partial<typeof recurringPixInvoice>) => assertRemoteSubscription({ ...recurringPixInvoice, ...patch }, "sub_existing", "reservation-fixture", "cus_owner", 500, "PIX");
  expect(() => check({ id: "different" })).toThrow("identificador");
  expect(() => check({ externalReference: "different" })).toThrow("referência");
  expect(() => check({ customer: "different" })).toThrow("cliente");
  expect(() => check({ value: 1 })).toThrow("valor");
  expect(() => check({ cycle: "YEARLY" })).toThrow("periodicidade");
  expect(() => check({ deleted: true })).toThrow("excluída");
  expect(() => check({ billingType: "CREDIT_CARD" })).toThrow("forma de pagamento");
});
test("pending Pix checkout reconciles an existing boleto subscription without another provider POST", async () => {
  const savedFetch = globalThis.fetch;
  const keys = ["ASAAS_CONNECTION_ENV", "ASAAS_CONNECTION_KEY", "LOVABLE_API_KEY", "ASAAS_CONNECTION_WEBHOOK_TOKEN", "ASAAS_LIVE_BILLING_ENABLED"] as const;
  const old = keys.map(name => process.env[name]);
  const pending = {
    id: "reservation-fixture", user_id: "reader-fixture", provider: "asaas",
    plan: "eternal", status: "pending", external_id: null as string | null,
    external_customer_id: "cus_owner", billing_type: "PIX", created_at: "2026-12-13T12:00:00Z",
  };
  let writes = 0;
  let requestCount = 0;
  // Local test doubles only: no live credentials, requests or database writes.
  const db = {
    from(table: string) {
      let action = "select";
      let patch: { external_id?: string } = {};
      const filters: [string, unknown][] = [];
      const execute = () => {
        if (table === "subscription_plans") return { data: { id: "eternal", name: "Eternal", price_cents: 500 }, error: null };
        if (table !== "subscriptions") throw new Error("unexpected table " + table);
        if (action === "update") {
          expect(filters).toContainEqual(["id", pending.id]);
          expect(filters).toContainEqual(["user_id", pending.user_id]);
          expect(filters).toContainEqual(["provider", "asaas"]);
          expect(filters).toContainEqual(["external_customer_id", pending.external_customer_id]);
          expect(filters).toContainEqual(["external_id", null]);
          expect(patch.external_id).toBe("sub_existing");
          pending.external_id = patch.external_id ?? null;
          writes++;
          return { data: null, error: null };
        }
        return { data: pending, error: null };
      };
      const chain = {
        select() { return chain; },
        eq(key: string, value: unknown) { filters.push([key, value]); return chain; },
        is(key: string, value: unknown) { filters.push([key, value]); return chain; },
        in() { return Promise.resolve({ data: [pending], error: null }); },
        single() { return Promise.resolve(execute()); },
        update(value: { external_id?: string }) { action = "update"; patch = value; return chain; },
        insert() { throw new Error("must not insert a second reservation"); },
        then(resolve: (value: ReturnType<typeof execute>) => unknown) { return Promise.resolve(execute()).then(resolve); },
      };
      return chain;
    },
  } as unknown as Parameters<typeof productionCheckout>[0];
  try {
    process.env.ASAAS_CONNECTION_ENV = "production";
    process.env.ASAAS_CONNECTION_KEY = "test-only";
    process.env.LOVABLE_API_KEY = "test-only";
    process.env.ASAAS_CONNECTION_WEBHOOK_TOKEN = "test".repeat(12);
    process.env.ASAAS_LIVE_BILLING_ENABLED = "true";
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      requestCount++;
      expect(init?.method).toBe("GET");
      const url = new URL(String(input));
      expect(url.origin).toBe("https://connector-gateway.lovable.dev");
      if (url.pathname === "/asaas/customers/cus_owner") return Response.json({ id: "cus_owner", externalReference: "reader-fixture", cpfCnpj: "12345678909" });
      if (url.pathname === "/asaas/subscriptions") {
        expect(url.searchParams.get("externalReference")).toBe(pending.id);
        return Response.json({ data: [recurringPixInvoice] });
      }
      if (url.pathname === "/asaas/subscriptions/sub_existing") return Response.json(recurringPixInvoice);
      if (url.pathname === "/asaas/subscriptions/sub_existing/payments") return Response.json({ data: [{ invoiceUrl: "https://www.asaas.com/i/existing-fixture" }] });
      throw new Error("unexpected request " + url.pathname);
    }) as typeof fetch;
    const result = await productionCheckout(db, "reader-fixture", "reader@example.test", { plan: "eternal", method: "PIX", cpf: "12345678909" });
    expect(result.url).toBe("https://www.asaas.com/i/existing-fixture");
    expect(pending.external_id).toBe("sub_existing");
    expect(writes).toBe(1);
    expect(requestCount).toBe(5);
  } finally {
    globalThis.fetch = savedFetch;
    keys.forEach((name, index) => {
      const previous = old[index];
      if (previous === undefined) delete process.env[name];
      else process.env[name] = previous;
    });
  }
});

test("cancellation finds a previously unlinked subscription using its exact reference and owner", async () => {
  const savedFetch = globalThis.fetch;
  const keys = ["ASAAS_CONNECTION_ENV", "ASAAS_CONNECTION_KEY", "LOVABLE_API_KEY"] as const;
  const old = keys.map(name => process.env[name]);
  const expected = { referenceId: "reservation-fixture", customerId: "cus_owner", externalId: null };
  const original = { ...recurringPixInvoice };
  let records: Record<string, unknown>[] = [original];
  let remote = original;
  let hasMore = false;
  let reads = 0;
  try {
    process.env.ASAAS_CONNECTION_ENV = "production";
    process.env.ASAAS_CONNECTION_KEY = "fixture-only";
    process.env.LOVABLE_API_KEY = "fixture-only";
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      expect(init?.method).toBe("GET");
      reads++;
      const parsed = new URL(String(url));
      if (parsed.pathname === "/asaas/subscriptions") {
        expect(parsed.searchParams.get("externalReference")).toBe(expected.referenceId);
        expect(parsed.searchParams.get("customer")).toBe(expected.customerId);
        expect(parsed.searchParams.get("includeDeleted")).toBe("true");
        return Response.json({ data: records, totalCount: records.length, hasMore });
      }
      expect(parsed.pathname).toBe("/asaas/subscriptions/sub_existing");
      return Response.json(remote);
    }) as typeof fetch;
    expect(await resolveConnectionCancellation(expected)).toEqual({ id: original.id, deleted: false });
    expect(reads).toBe(2);
    // Wrong payment terms do not prevent a legitimate owner from canceling.
    records = [{ ...original, value: 8, billingType: "CREDIT_CARD" }];
    remote = { ...original, value: 8, billingType: "CREDIT_CARD" };
    expect(await resolveConnectionCancellation(expected)).toEqual({ id: original.id, deleted: false });
    records = [{ ...original, deleted: true }];
    const before = reads;
    expect(await resolveConnectionCancellation(expected)).toEqual({ id: original.id, deleted: true });
    expect(reads - before).toBe(1);
    for (const invalid of [[], [original, original], [{ ...original, customer: "other" }], [{ ...original, externalReference: "other" }]]) {
      records = invalid;
      const start = reads;
      await expect(resolveConnectionCancellation(expected)).rejects.toThrow();
      expect(reads - start).toBe(1);
    }
    records = [original];
    remote = { ...original, customer: "other" };
    await expect(resolveConnectionCancellation(expected)).rejects.toThrow("vínculo");
    remote = original;
    await expect(resolveConnectionCancellation({ ...expected, externalId: "different" })).rejects.toThrow();
    hasMore = true;
    await expect(resolveConnectionCancellation(expected)).rejects.toThrow("uma única assinatura");
  } finally {
    globalThis.fetch = savedFetch;
    keys.forEach((name, index) => {
      const previous = old[index];
      if (previous === undefined) delete process.env[name];
      else process.env[name] = previous;
    });
  }
});
test("cancellation requires explicit selection and provider confirmation before releasing the local subscription", () => {
  const server = readFileSync("src/lib/billing.functions.ts", "utf8");
  const ui = readFileSync("src/routes/_authenticated/assinatura.tsx", "utf8");
  const cancel = server.slice(server.indexOf("export const cancelSubscription"), server.indexOf("export const checkSubscriptionPayment"));
  expect(cancel).toContain('subscriptionId: z.string().uuid()');
  expect(cancel).toContain('.eq("id", data.subscriptionId).eq("user_id", userId)');
  expect(cancel).toContain('referenceId: s.id, customerId: s.external_customer_id, externalId: s.external_id');
  expect(cancel.indexOf('if (!target.deleted) await asaasConnectionProvider().cancelSubscription(target.id)')).toBeLessThan(cancel.indexOf('const renewal ='));
  expect(cancel).toContain('.gt("current_period_end", now)');
  expect(cancel).toContain('current_period_end.is.null,current_period_end.lte.');
  expect(ui).toContain('cancel({ data: { subscriptionId } })');
  expect(ui).toContain('doCancel.mutate(cancelTarget.id)');
});
