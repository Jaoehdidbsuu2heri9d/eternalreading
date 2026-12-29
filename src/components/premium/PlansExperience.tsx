import { Link } from "@tanstack/react-router";
import { AlertCircle, ArrowRight, BookOpen, Check, ChevronDown, Crown, Gem, Palette, RefreshCw, ShieldCheck, Sparkles, Sun } from "lucide-react";
import { Button } from "@/components/common/EButton";
import type { PlanTier } from "@/lib/types";
import type { PremiumAvailability } from "@/lib/premium/types";
import { PREMIUM_THEMES, PREMIUM_SKINS, canUsePremiumVisual } from "@/lib/premium/presentation";
import { PremiumCrest } from "./PremiumCrest";
import "./premium.css";

export type PremiumPlan = {
  id: PlanTier; name: string; tagline: string; price_label: string; price_cents: number | null; perks: string[];
};
export type ChosenPlan = { id: "eternal" | "eternal_sunshine"; name: string; price: string; priceCents: number };

export interface PlansExperienceProps {
  plans: PremiumPlan[];
  currentPlan: PlanTier | undefined;
  loading: boolean;
  error: string | null;
  premiumReady: boolean;
  allowances: PremiumAvailability["allowances"] | null;
  onRetry: () => void;
  onChoose: (plan: ChosenPlan) => void;
}

export function PlansExperience({ plans, currentPlan, loading, error, premiumReady, allowances, onRetry, onChoose }: PlansExperienceProps) {
  return <div className="premium-page premium-plans">
    <header className="premium-page-heading">
      <Link to="/assinatura" className="premium-backlink">Minha assinatura</Link>
      <span aria-hidden="true">/</span><span>Planos Eternal</span>
    </header>

    <section className="premium-intro" aria-labelledby="premium-plans-title">
      <div className="premium-intro-copy">
        <p className="premium-kicker"><Crown size={16} aria-hidden="true" /> Para quem vive cada história</p>
        <h1 id="premium-plans-title">Escolha seu<br />plano Eternal.</h1>
        <p className="premium-lead">Leia todos os capítulos de graça. Com uma assinatura, você apoia a Eternal e desbloqueia novas formas de personalizar seu perfil.</p>
        <div className="premium-intro-actions">
          <a href="#escolher-plano" className="premium-primary-link">Escolher meu plano <ChevronDown size={17} aria-hidden="true" /></a>
          <Link to="/imortais" className="premium-text-link">Conhecer o Salão dos Imortais <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
        <p className="premium-free-note"><BookOpen size={16} aria-hidden="true" /> Ler continua gratuito. Sempre.</p>
      </div>
      <div className="premium-intro-art">
        <div className="premium-arch" aria-hidden="true"><PremiumCrest variant="eternal_sunshine" /></div>
        <p>Uma comunidade.<br /><strong>Infinitas jornadas.</strong></p>
      </div>
    </section>

    <section id="escolher-plano" aria-labelledby="plans-heading" className="premium-plan-section">
      <div className="premium-section-heading">
        <div><h2 id="plans-heading">Compare os benefícios</h2><p>Todos os planos incluem a leitura sem anúncios.</p></div>
        <span className="premium-payment-note"><ShieldCheck size={16} aria-hidden="true" /> Pix ou cartão</span>
      </div>

      {loading ? <div className="premium-plan-grid" aria-busy="true" aria-label="Carregando planos">{[0, 1, 2].map(index => <div className="premium-plan-loading" key={index} />)}</div>
        : error ? <div role="alert" className="premium-empty"><AlertCircle aria-hidden="true" /><h3>{error}</h3><p>Tente carregar novamente para consultar os valores e benefícios.</p><Button variant="secondary" onClick={onRetry}><RefreshCw size={16} aria-hidden="true" /> Tentar novamente</Button></div>
        : plans.length === 0 ? <div className="premium-empty"><Gem aria-hidden="true" /><h3>Os planos estão sendo preparados</h3><p>Volte em instantes para consultar o catálogo.</p><Button variant="secondary" onClick={onRetry}>Atualizar planos</Button></div>
        : <div className="premium-plan-grid">
          {plans.map(plan => {
            const current = currentPlan === plan.id;
            const paid = plan.id !== "free";
            const sunshine = plan.id === "eternal_sunshine";
            const Icon = sunshine ? Sun : paid ? Crown : BookOpen;
            const allowance = premiumReady && plan.id !== "free" ? allowances?.[plan.id] : null;
            return <article key={plan.id} className={`premium-plan premium-plan--${plan.id}`} aria-label={`Plano ${plan.name}`}>
              <div className="premium-plan-top"><span className="premium-plan-symbol"><Icon size={25} strokeWidth={1.4} aria-hidden="true" /></span>{current ? <span className="premium-current-label"><Check size={13} aria-hidden="true" /> Seu plano</span> : sunshine ? <span className="premium-top-label">A experiência completa</span> : null}</div>
              <h3>{plan.name}</h3>
              <p className="premium-plan-tagline">{plan.tagline}</p>
              <p className="premium-price">{plan.price_label}</p>
              <p className="premium-price-note">{paid ? "Cobrança mensal. Cancele quando quiser." : "Sem cartão e sem mensalidade."}</p>
              {plan.id === "free" ? <Button variant="outline" disabled>{current ? "Seu plano" : "Incluído"}</Button>
                : current ? <Link to="/imortais" className="premium-plan-action premium-plan-action--current">Entrar no meu salão <ArrowRight size={16} aria-hidden="true" /></Link>
                : <Button variant={sunshine ? "secondary" : "primary"} className="premium-plan-subscribe" disabled={!Number.isSafeInteger(plan.price_cents) || !plan.price_cents || plan.price_cents <= 0} onClick={() => onChoose({ id: plan.id as "eternal" | "eternal_sunshine", name: plan.name, price: plan.price_label, priceCents: plan.price_cents ?? 0 })}>Assinar {plan.name}</Button>}
              {premiumReady && <div className="plan-highlight">
                {allowance ? <div><strong>{allowance.coins.toLocaleString("pt-BR")} Eternal Coins</strong> por ciclo pago</div> : <div><strong>Leitura ilimitada</strong>Todos os capítulos sem anúncios</div>}
              </div>}
              <div className="premium-perks-title">{paid ? "Seu apoio desbloqueia" : "Você já faz parte"}</div>
              <ul className="premium-plan-perks">
                {paid && premiumReady && <li><Sparkles size={15} aria-hidden="true"/><span>{sunshine ? "6 molduras animadas, 6 efeitos de nick e 6 emblemas" : "3 molduras animadas, 3 efeitos de nick e 3 emblemas"}</span></li>}
                {paid && !plan.perks.some(perk => /(?:foto|avatar).*gif/i.test(perk)) && <li><Check size={15} aria-hidden="true" /><span>Foto de perfil em GIF</span></li>}
                {allowance && <>
                {allowance.talents && <li><Sparkles size={15} aria-hidden="true" /><span>{allowance.talents} pontos iniciais de talento para ganhar Coins diariamente</span></li>}
                <li><Check size={15} aria-hidden="true" /><span>{allowance.choices} {allowance.choices === 1 ? "cosmético à sua escolha" : "cosméticos à sua escolha"} por ciclo pago</span></li>
                <li><Check size={15} aria-hidden="true" /><span>{allowance.presets} composições de perfil salvas</span></li>
                <li><Check size={15} aria-hidden="true" /><span>{PREMIUM_THEMES.filter(t => canUsePremiumVisual(plan.id, t.plan)).length} temas e {PREMIUM_SKINS.filter(t => canUsePremiumVisual(plan.id, t.plan)).length} visuais do Fagulha</span></li>
              </>}{plan.perks.filter(perk => !allowance || !/Eternal Coins ao ativar/i.test(perk)).map((perk, index) => <li key={`${perk}-${index}`}><Check size={15} aria-hidden="true" /><span>{perk}</span></li>)}</ul>
            </article>;
          })}
        </div>}
    </section>

    {premiumReady && !loading && !error && plans.length > 0 && allowances?.eternal.talents && <section className="talent-hall">
      <h2>O que você ganha ao ler?</h2>
      <div className="talent-grid">
        <article><BookOpen aria-hidden="true" /><h3>Coins todos os dias</h3><p>Distribua pontos entre capítulos, obras diferentes e dias seguidos. Cada nível atingido vale 1 Coin por dia. O limite sobe 1 ponto por mês pago adicional, até 15.</p></article>
        <article><Gem aria-hidden="true" /><h3>Cosméticos permanentes</h3><p>Escolha peças da coleção no Salão durante o ciclo pago. Os itens resgatados ficam com você mesmo após o cancelamento.</p></article>
        <article><Crown aria-hidden="true" /><h3>Selos de fidelidade</h3><p>Ganhe selos ao completar 1, 3, 6 e 12 meses pagos. A contagem considera meses distintos e não exige uma sequência.</p></article>
      </div>
      <p>Os valores exibidos valem para novos ciclos confirmados. Consulte as recompensas do ciclo atual no Salão dos Imortais.</p>
    </section>}

    <section className="premium-benefits-story" aria-labelledby="premium-expression-title">
      <div className="premium-benefits-copy"><Palette size={25} strokeWidth={1.4} aria-hidden="true" /><h2 id="premium-expression-title">Um perfil com<br />a sua presença.</h2><p>Combine moldura, nick e emblema. Sua insígnia acompanha você no perfil, nos comentários e no ranking enquanto a assinatura estiver ativa.</p><Link to="/personalizar" className="premium-text-link">Explorar a personalização <ArrowRight size={16} aria-hidden="true" /></Link></div>
      <div className="premium-profile-art" aria-hidden="true"><div className="premium-profile-cover" /><div className="premium-profile-avatar"><PremiumCrest compact variant="eternal_sunshine" /></div><div className="premium-profile-line premium-profile-line--name" /><div className="premium-profile-line" /><div className="premium-profile-pills"><span /><span /><span /></div><div className="premium-profile-signature"><Crown size={14} /> Eternal Sunshine</div></div>
    </section>

    {premiumReady && <section className="premium-salon-invitation" aria-labelledby="salon-invitation-title"><div><Sparkles size={23} aria-hidden="true" /><h2 id="salon-invitation-title">Seu apoio abre novas portas.</h2><p>No Salão dos Imortais, acompanhe as recompensas do seu ciclo pago, escolha cosméticos da coleção e veja sua jornada como apoiador.</p></div><Link to="/imortais" className="premium-primary-link">Entrar no salão <ArrowRight size={17} aria-hidden="true" /></Link></section>}

    <section className="premium-assurances" aria-label="Informações da assinatura">
      <div><ShieldCheck size={21} aria-hidden="true" /><h3>Pagamento protegido</h3><p>Pix aqui na Eternal ou cartão na página segura do Asaas. A ativação ocorre após a confirmação.</p></div>
      <div><BookOpen size={21} aria-hidden="true" /><h3>Histórias para todos</h3><p>A biblioteca e os capítulos continuam gratuitos e sem anúncios para todos os membros.</p></div>
      <div><Crown size={21} aria-hidden="true" /><h3>Você tem o controle</h3><p>Consulte pagamentos e cancele a renovação na área <Link to="/assinatura">Minha assinatura</Link>.</p></div>
    </section>

    <section className="premium-faq" aria-labelledby="premium-faq-title"><h2 id="premium-faq-title">Antes do próximo capítulo</h2>
      <details><summary>Preciso assinar para ler?<ChevronDown size={17} aria-hidden="true" /></summary><p>Não. A leitura, os favoritos, o histórico e as missões do Sistema continuam disponíveis para membros. A assinatura acrescenta benefícios de personalização e ajuda a manter a comunidade.</p></details>
      <details><summary>Como funciona a renovação?<ChevronDown size={17} aria-hidden="true" /></summary><p>No Pix, você paga cada cobrança mensal por QR Code ou Copia e Cola. No cartão, a renovação é mensal até o cancelamento. Você acompanha tudo em Minha assinatura.</p></details>
      <details><summary>E se eu cancelar?<ChevronDown size={17} aria-hidden="true" /></summary><p>Você pode cancelar a renovação em Minha assinatura. Os benefícios já pagos permanecem até o fim do período válido; sua conta e sua leitura continuam disponíveis.</p></details>
    </section>
  </div>;
}
