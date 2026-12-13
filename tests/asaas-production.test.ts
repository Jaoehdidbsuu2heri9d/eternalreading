import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { asaasConnectionCall, assertCustomerOwner, assertVerifiedPayment, safeAsaasInvoice, validConnectionWebhookToken, paymentSchema } from "../src/lib/billing/asaas-connection.server";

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
  expect(cancel).toContain('if (s.external_customer_id || s.status !== "pending")');
  expect(cancel).toContain('.is("external_id", null).is("external_customer_id", null).select("id").maybeSingle()');
});
