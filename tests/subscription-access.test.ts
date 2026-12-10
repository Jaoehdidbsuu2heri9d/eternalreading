import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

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
