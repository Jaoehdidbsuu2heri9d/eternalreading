import { test, expect } from "bun:test";
import { assertCustomerOwner, assertVerifiedPayment, safeAsaasInvoice, validConnectionWebhookToken, paymentSchema } from "../src/lib/billing/asaas-connection.server";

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
