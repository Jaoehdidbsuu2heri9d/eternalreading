import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { subscriptionCheckoutDestination, subscriptionInvoiceAction } from "../src/lib/billing-ui";

const signature = readFileSync("src/routes/_authenticated/assinatura.tsx", "utf8");
const plans = readFileSync("src/routes/_authenticated/planos.tsx", "utf8");
const desktop = readFileSync("src/components/DesktopSidebar.tsx", "utf8");
const mobile = readFileSync("src/components/MobileNav.tsx", "utf8");
const userMenu = readFileSync("src/components/UserMenu.tsx", "utf8");

test("o acesso à assinatura está disponível na navegação principal e na navegação móvel", () => {
  expect(desktop).toContain('{ to: "/assinatura", label: "Assinatura Eternal", Icon: CreditCard }');
  expect(mobile).toContain('{ to: "/assinatura", label: "Minha assinatura", Icon: CreditCard }');
  expect(userMenu).toContain('navigate({ to: "/assinatura" })');
});

test("a área da assinatura trata erros e exibe período, benefícios e histórico", () => {
  expect(signature).toContain('queryKey: ["my-subscription", user?.id]');
  expect(signature).toContain("if (subscriptions.error) throw subscriptions.error");
  expect(signature).toContain("if (payments.error) throw payments.error");
  expect(signature).toContain("Histórico de pagamentos");
  expect(signature).toContain("Benefícios do plano");
  expect(signature).toContain("Cancelar renovação");
});

test("a tela de planos não inicia checkout com dados de catálogo carregados parcialmente", () => {
  expect(plans).toContain("if (error) throw error");
  expect(plans).toContain("Os planos não carregaram");
  expect(plans).toContain("provedor de pagamento configurado");
});

test("Pix is displayed inside Eternal; hosted card checkout opens separately", () => {
  const server = readFileSync("src/lib/billing.functions.ts","utf8");
  const panel = readFileSync("src/components/billing/PixPaymentDialog.tsx","utf8");
  const view = readFileSync("src/components/billing/PixPaymentView.tsx","utf8");
  expect(plans).toContain("onPix(subscriptionId)");
  expect(plans).not.toContain("window.location.href = url");
  expect(plans).toContain('target="_blank" rel="noopener noreferrer"');
  expect(signature).toContain("<PixPaymentDialog");
  expect(server).toContain("return getExistingSubscriptionPix(supabaseAdmin, context.userId, data.subscriptionId, data.paymentId)");
  expect(panel).toContain('eq("subscription_id", subscriptionId)');
  expect(panel).toContain("refetchIntervalInBackground: false");
  expect(view).toContain("navigator.clipboard.writeText(charge.payload)");
  expect(view).toContain("field.current?.select()");
});


test("production Pix never accepts a hosted invoice, including an older server response", () => {
  const invoice = "https://www.asaas.com/i/fixture";
  expect(subscriptionCheckoutDestination({kind:"pix",url:null,subscriptionId:"local-fixture"},"PIX")).toEqual({kind:"pix",subscriptionId:"local-fixture"});
  expect(subscriptionCheckoutDestination({kind:"card",url:invoice,subscriptionId:"local-fixture"},"CREDIT_CARD")).toEqual({kind:"hosted",url:invoice,sandbox:false});
  expect(subscriptionCheckoutDestination({kind:"sandbox",url:"https://sandbox.asaas.com/i/fixture",subscriptionId:null},"PIX")).toEqual({kind:"hosted",url:"https://sandbox.asaas.com/i/fixture",sandbox:true});
  for (const result of [{url:invoice,subscriptionId:"local-fixture"},{kind:"card",url:invoice},{kind:"pix",url:invoice,subscriptionId:"local-fixture"},{kind:"sandbox",url:invoice},{kind:"pix",url:null,subscriptionId:null}]) {
    expect(() => subscriptionCheckoutDestination(result,"PIX")).toThrow();
  }
  expect(() => subscriptionCheckoutDestination({kind:"card",url:"https://asaas.com.evil.test/i/fixture"},"CREDIT_CARD")).toThrow();
});

test("production Pix invoice history opens the exact QR code, never the hosted page", () => {
  const sub = {id:"local-fixture",provider:"asaas",billing_type:"PIX",status:"pending",cancel_at_period_end:false};
  const payment = {subscription_id:sub.id,external_id:"pay_fixture",provider:"asaas",billing_type:"BOLETO",status:"PENDING",paid_at:null,invoice_url:"https://www.asaas.com/i/fixture"};
  expect(subscriptionInvoiceAction(payment,[sub])).toEqual({kind:"pix",subscriptionId:sub.id,paymentId:"pay_fixture"});
  expect(subscriptionInvoiceAction({...payment,invoice_url:null},[sub]).kind).toBe("pix");
  expect(subscriptionInvoiceAction({...payment,billing_type:"PIX"},[sub]).kind).toBe("pix");
  for (const status of ["expired","canceled","paused"]) expect(subscriptionInvoiceAction(payment,[{...sub,status}]).kind).toBe("none");
  expect(subscriptionInvoiceAction(payment,[{...sub,cancel_at_period_end:true}]).kind).toBe("none");
  expect(subscriptionInvoiceAction(payment,[]).kind).toBe("none");
  expect(subscriptionInvoiceAction({...payment,status:"RECEIVED"},[sub]).kind).toBe("none");
  expect(subscriptionInvoiceAction({...payment,billing_type:"CREDIT_CARD"},[sub]).kind).toBe("none");
  expect(subscriptionInvoiceAction({...payment,billing_type:"CREDIT_CARD"},[{...sub,billing_type:"CREDIT_CARD"}]).kind).toBe("hosted");
  expect(signature.match(/<InvoiceAction payment=/g)?.length).toBe(2);
  expect(signature).not.toContain("href={payment.invoice_url}");
  expect(signature).toContain("paymentId={pix.paymentId}");
  expect(plans).toContain("Gerar Pix na Eternal");
  const server = readFileSync("src/lib/billing.functions.ts","utf8");
  expect(server).toContain('process.env["ASAAS_CONNECTION_KEY"] || process.env["ASAAS_CONNECTION_ENV"] === "production" || process.env["ASAAS_LIVE_BILLING_ENABLED"] === "true"');
});

test("new price quotes and immutable contracted amounts remain separate",()=>{
  const checkout=readFileSync("src/lib/billing/production-checkout.server.ts","utf8");
  const provider=readFileSync("src/lib/billing/asaas-connection.server.ts","utf8");
  const pix=readFileSync("src/lib/billing/pix-checkout.server.ts","utf8");
  const migration=readFileSync("drizzle/migrations/0051_subscription_contract_prices.sql","utf8");
  expect(checkout).toContain("quotedCatalogPrice(input.plan, plan.data.price_cents, input.expectedPriceCents)");
  expect(checkout).toContain("const pendingPrice = contractPrice(pending)");
  expect(checkout.indexOf("assertReservationPrice(reserved.data, quoted)")).toBeLessThan(checkout.indexOf("await provider.createCustomer"));
  expect(checkout).toContain("amountCents: quoted");
  expect(provider).toContain("const priceCents = contractPrice(sub)");
  expect(pix).toContain("const priceCents = contractPrice(sub)");
  expect(plans).toContain("expectedPriceCents: plan.priceCents");
  expect(migration).toContain("BEFORE INSERT OR UPDATE");
  expect(migration).toContain("NEW.contract_price_cents IS DISTINCT FROM OLD.contract_price_cents");
  expect(migration).not.toContain("UPDATE public.subscription_plans");
});
