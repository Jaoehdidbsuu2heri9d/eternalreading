import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { asaasConnectionCall, resolveConnectionCancellation, assertRemoteSubscription, matchesSubscriptionBillingType, assertCustomerOwner, assertVerifiedPayment, safeAsaasInvoice, validConnectionWebhookToken, paymentSchema } from "../src/lib/billing/asaas-connection.server";

import { productionCheckout } from "../src/lib/billing/production-checkout.server";
import { assertReservationPrice, catalogPrice, contractPrice, quotedCatalogPrice } from "../src/lib/billing/contract-price";
import { assertOpenPixPayment, parsePixQr, getExistingSubscriptionPix, checkExistingSubscriptionPix } from "../src/lib/billing/pix-checkout.server";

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
    plan: "eternal", contract_price_cents: 500, status: "pending", external_id: null as string | null,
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
        if (table === "subscription_plans") return { data: { id: "eternal", name: "Eternal", price_cents: 800 }, error: null };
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
    const result = await productionCheckout(db, "reader-fixture", "reader@example.test", { plan: "eternal", method: "PIX", cpf: "12345678909", expectedPriceCents: 800 });
    expect(result.kind).toBe("pix");
    expect(result.url).toBeNull();
    expect(result.subscriptionId).toBe(pending.id);
    expect(pending.external_id).toBe("sub_existing");
    expect(writes).toBe(1);
    expect(requestCount).toBe(4);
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

const pixImageFixture = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+Xl1sAAAAASUVORK5CYII=";
const qrFixture = { encodedImage: pixImageFixture, payload: "000201TEST_ONLY_NOT_A_PAYABLE_PIX_CODE", expirationDate: "2099-12-31 23:59:59" };
test("Pix response validates image, expiry and payload and uses the actual payable amount", () => {
  expect(parsePixQr(qrFixture, 0).expiresAt).toBe("2100-01-01T02:59:59.000Z");
  for (const patch of [{encodedImage: "not-base64"}, {encodedImage: "YQ==".repeat(8)}, {payload:"invalid"}, {expirationDate:"invalid"}, {expirationDate:"2000-01-01 12:00:00"}]) {
    expect(() => parsePixQr({...qrFixture,...patch}, Date.parse("2026-12-13T00:00:00Z"))).toThrow();
  }
  const identity = {...expected, billingType: "PIX" as const};
  const pending = {...paid, billingType:"BOLETO", status:"PENDING"};
  expect(assertOpenPixPayment(pending, paid.id, identity)).toBe(500);
  expect(assertOpenPixPayment({...pending, status:"OVERDUE", value:5.25, originalValue:5}, paid.id, identity)).toBe(525);
  for (const patch of [{status:"RECEIVED"},{status:"DELETED"},{deleted:true},{value:1},{value:1,originalValue:5},{customer:"other"},{subscription:"other"},{billingType:"CREDIT_CARD"}]) {
    expect(() => assertOpenPixPayment({...pending,...patch}, paid.id, identity)).toThrow();
  }
});
test("read-only Pix uses the owner's oldest outstanding payment and never creates another charge", async () => {
  const savedFetch = globalThis.fetch;
  const names = ["ASAAS_CONNECTION_ENV","ASAAS_CONNECTION_KEY","LOVABLE_API_KEY"] as const;
  const old = names.map(name => process.env[name]);
  const sub = {id:"reservation-fixture",plan:"eternal",contract_price_cents:500,status:"pending",external_id:"sub_existing",external_customer_id:"cus_owner",cancel_at_period_end:false};
  const calls: string[] = [];
  let denied = false, canceled = false, mismatched = false, open = true;
  const db = {
    from(table:string) {
      const filters: Record<string,unknown> = {};
      const chain = {
        select() { return chain; },
        eq(key:string,value:unknown) { filters[key]=value; return chain; },
        maybeSingle() {
          expect(table).toBe("subscriptions");
          expect(filters).toEqual({id:sub.id,user_id:"reader-fixture",provider:"asaas",billing_type:"PIX"});
          return Promise.resolve({ data: denied ? null : {...sub,cancel_at_period_end:canceled}, error:null });
        },
        single() { expect(table).toBe("subscription_plans"); return Promise.resolve({data:{price_cents:500},error:null}); },
        update() { throw new Error("must not mutate an already-linked subscription"); },
        insert() { throw new Error("must not insert"); },
      };
      return chain;
    },
  } as unknown as Parameters<typeof getExistingSubscriptionPix>[0];
  try {
    process.env.ASAAS_CONNECTION_ENV="production";process.env.ASAAS_CONNECTION_KEY="test-only";process.env.LOVABLE_API_KEY="test-only";
    globalThis.fetch=(async (input:string|URL|Request,init?:RequestInit)=>{
      expect(init?.method).toBe("GET");
      const url=new URL(String(input));calls.push(url.pathname);
      if(url.pathname==="/asaas/subscriptions/sub_existing")return Response.json(recurringPixInvoice);
      if(url.pathname==="/asaas/subscriptions/sub_existing/payments")return Response.json({data:open?[{id:"pay_future",status:"PENDING",dueDate:"2027-01-13"},{id:"pay_oldest",status:"PENDING",dueDate:"2026-12-13"},{id:"pay_paid",status:"RECEIVED",dueDate:"2026-11-13"}]:[]});
      if(url.pathname==="/asaas/payments/pay_oldest")return Response.json({...paid,id:"pay_oldest",subscription:"sub_existing",customer:mismatched?"other":"cus_owner",status:"PENDING",billingType:"BOLETO"});
      if(url.pathname==="/asaas/payments/pay_future")return Response.json({...paid,id:"pay_future",subscription:"sub_existing",customer:"cus_owner",status:"PENDING",billingType:"PIX",dueDate:"2027-01-13"});
      if(url.pathname==="/asaas/payments/pay_oldest/pixQrCode" || url.pathname==="/asaas/payments/pay_future/pixQrCode")return Response.json(qrFixture);
      throw new Error("unexpected request");
    }) as typeof fetch;
    const result=await getExistingSubscriptionPix(db,"reader-fixture",sub.id);
    expect(result).toEqual({kind:"ready",charge:{paymentId:"pay_oldest",amountCents:500,dueDate:"2026-12-13",encodedImage:qrFixture.encodedImage,payload:qrFixture.payload,expiresAt:"2100-01-01T02:59:59.000Z"}});
    expect(calls).toEqual(["/asaas/subscriptions/sub_existing","/asaas/subscriptions/sub_existing/payments","/asaas/payments/pay_oldest","/asaas/payments/pay_oldest/pixQrCode"]);
    calls.length=0;
    const selected = await getExistingSubscriptionPix(db,"reader-fixture",sub.id,"pay_future");
    expect(selected.kind).toBe("ready");
    if (selected.kind === "ready") expect(selected.charge.paymentId).toBe("pay_future");
    expect(calls).toContain("/asaas/payments/pay_future/pixQrCode");
    expect(calls).not.toContain("/asaas/payments/pay_oldest/pixQrCode");
    for (const wrong of ["pay_paid", "pay_other"]) {
      calls.length=0;
      await expect(getExistingSubscriptionPix(db,"reader-fixture",sub.id,wrong)).rejects.toThrow("não está em aberto");
      expect(calls).toEqual(["/asaas/subscriptions/sub_existing","/asaas/subscriptions/sub_existing/payments"]);
    }
    calls.length=0;denied=true;
    await expect(getExistingSubscriptionPix(db,"reader-fixture",sub.id)).rejects.toThrow();
    expect(calls).toHaveLength(0);
    denied=false;canceled=true;
    await expect(getExistingSubscriptionPix(db,"reader-fixture",sub.id)).rejects.toThrow();
    expect(calls).toHaveLength(0);
    canceled=false;mismatched=true;
    await expect(getExistingSubscriptionPix(db,"reader-fixture",sub.id)).rejects.toThrow();
    expect(calls).not.toContain("/asaas/payments/pay_oldest/pixQrCode");
    calls.length=0;mismatched=false;
    await expect(checkExistingSubscriptionPix(db,"reader-fixture",sub.id,"pay_other")).rejects.toThrow();
    expect(calls).toEqual(["/asaas/subscriptions/sub_existing/payments"]);
    open=false;
    expect(await getExistingSubscriptionPix(db,"reader-fixture",sub.id)).toEqual({kind:"empty"});
  } finally {
    globalThis.fetch=savedFetch;
    names.forEach((name,index)=>{const value=old[index];if(value===undefined)delete process.env[name];else process.env[name]=value;});
  }
});

test("new quotes are R$8/R$13 and existing contracts retain R$5/R$10", () => {
  expect(catalogPrice("eternal",800)).toBe(800);
  expect(catalogPrice("eternal_sunshine",1300)).toBe(1300);
  expect(contractPrice({plan:"eternal",contract_price_cents:500})).toBe(500);
  expect(contractPrice({plan:"eternal_sunshine",contract_price_cents:1000})).toBe(1000);
  expect(contractPrice({plan:"eternal",contract_price_cents:800})).toBe(800);
  expect(contractPrice({plan:"eternal_sunshine",contract_price_cents:1300})).toBe(1300);
  expect(contractPrice({plan:"eternal"})).toBe(500);
  for (const bad of [null,0,1,501,1300]) expect(()=>contractPrice({plan:"eternal",contract_price_cents:bad})).toThrow();
  expect(()=>contractPrice({plan:"free",contract_price_cents:500})).toThrow();
  expect(()=>quotedCatalogPrice("eternal",800,500)).toThrow("preço do plano mudou");
  expect(()=>assertReservationPrice({plan:"eternal",contract_price_cents:800},500)).toThrow("Nenhuma cobrança foi criada");
  expect(()=>assertReservationPrice({plan:"eternal"},800)).toThrow();
  expect(assertReservationPrice({plan:"eternal",contract_price_cents:800},800)).toBe(800);
  expect(()=>assertVerifiedPayment(paid,{...expected,priceCents:contractPrice({plan:"eternal",contract_price_cents:500})})).not.toThrow();
  expect(()=>assertVerifiedPayment(paid,{...expected,priceCents:800})).toThrow();
  expect(()=>assertVerifiedPayment({...paid,value:8},{...expected,priceCents:800})).not.toThrow();
});
