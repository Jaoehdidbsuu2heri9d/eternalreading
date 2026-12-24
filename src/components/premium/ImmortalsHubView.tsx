import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { AlertCircle, ArrowRight, BookOpen, CalendarDays, Check, CheckCircle2, Coins, Crown, Gem, Gift, History, LockKeyhole, Palette, RefreshCw, Search, Sparkles, Sun, X } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CosmeticPreview } from "@/components/cosmetics/CosmeticPreview";
import type { PremiumCosmetic, PremiumHub } from "@/lib/premium/types";
import { KIND_LABEL, RARITY_COLOR, RARITY_LABEL } from "@/lib/cosmetics";
import { PLAN_LABEL } from "@/lib/types";
import { PremiumCrest } from "./PremiumCrest";
import "./premium.css";

export type ImmortalsTab = "salon" | "collection" | "style" | "readings";
export type HubNotice = { kind: "success" | "error"; text: string };

export interface ImmortalsHubViewProps {
  hub: PremiumHub | null;
  loading: boolean;
  loadError: boolean;
  retry: () => void;
  tab: ImmortalsTab;
  onTab: (tab: ImmortalsTab) => void;
  notice: HubNotice | null;
  dismissNotice: () => void;
  busy: boolean;
  onClaimCoins: (cycleId: string) => void;
  onClaimCosmetic: (cycleId: string, cosmeticId: string) => Promise<boolean>;
  talents?: ReactNode;
  personalization: ReactNode;
  readings: ReactNode;
}

function brazilDate(value: string) {
  return new Date(value).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric", timeZone: "America/Sao_Paulo" });
}

/** Presentation-only hub; fixtures remain in the test harness, never in the app. */
export function ImmortalsHubView({ hub, loading, loadError, retry, tab, onTab, notice, dismissNotice, busy, onClaimCoins, onClaimCosmetic, talents, personalization, readings }: ImmortalsHubViewProps) {
  const [selected, setSelected] = useState<PremiumCosmetic | null>(null);
  const [filter, setFilter] = useState<"all" | "available" | "owned">("all");
  const [search, setSearch] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const cycle = hub?.cycle ?? null;
  const paid = !!hub && hub.plan !== "free";
  const remaining = cycle ? Math.max(0, cycle.choices - cycle.choicesUsed) : 0;
  const hasAccess = (item: PremiumCosmetic) => !!hub && (hub.plan === "eternal_sunshine" || hub.plan === item.requiredPlan);
  const canChoose = !!cycle?.available && remaining > 0;
  const collection = (hub?.collection ?? []).filter(item => (!search.trim() || `${item.name} ${item.description}`.toLocaleLowerCase("pt-BR").includes(search.trim().toLocaleLowerCase("pt-BR"))) && (filter === "all" || (filter === "owned" ? item.owned : hasAccess(item) && !item.owned)));
  const claimedHistory = hub?.history ?? [];
  const milestone = [...(hub?.loyalty.milestones ?? [])].reverse().find(item => item.earned);
  const pendingMilestone = hub?.loyalty.milestones.find(item => !item.earned);

  return <div className="premium-page immortals-page">
    <header className="premium-page-heading immortals-heading"><div><Crown size={16} aria-hidden="true" /><span>Área de assinantes</span></div><Link to="/assinatura" className="premium-backlink">Gerenciar assinatura <ArrowRight size={15} aria-hidden="true" /></Link></header>
    <section className="immortals-hero" aria-labelledby="immortals-title">
      <div className="immortals-hero-copy"><h1 id="immortals-title">Salão dos<br />Imortais.</h1><p>Sua presença deixa uma marca.<br />Este é o lugar para cuidar dela.</p><Link to="/personalizar" className="premium-text-link">Ver meu perfil personalizado <ArrowRight size={16} aria-hidden="true" /></Link></div>
      <div className={`immortals-member-card ${hub?.plan === "eternal_sunshine" ? "immortals-member-card--sunshine" : ""}`}>
        <PremiumCrest variant={hub?.plan ?? "eternal"} />
        <div><span className="immortals-member-label">{loading ? "Consultando seu plano" : "Seu plano"}</span><h2>{loading ? "…" : hub ? PLAN_LABEL[hub.plan] : "Sua jornada"}</h2>
          {hub?.available && paid ? <p className="immortals-membership-status"><CheckCircle2 size={13} aria-hidden="true" /> Benefícios ativos</p> : !loading && !loadError && <p>Bem-vindo à Eternal</p>}
          {hub?.validUntil && <p className="immortals-membership-date">{hub.subscription?.renewalCanceled ? "Benefícios até" : "Período válido até"}<br /><strong>{brazilDate(hub.validUntil)}</strong></p>}
        </div>
      </div>
    </section>

    {notice && <div className={`immortals-notice immortals-notice--${notice.kind}`} role={notice.kind === "error" ? "alert" : "status"}>{notice.kind === "error" ? <AlertCircle size={19} aria-hidden="true" /> : <CheckCircle2 size={19} aria-hidden="true" />}<p>{notice.text}</p><button type="button" onClick={dismissNotice} aria-label="Fechar mensagem"><X size={18} /></button></div>}

    {loading ? <div className="immortals-loading" aria-busy="true" aria-label="Carregando seu salão"><div /><div /><div /></div>
      : loadError ? <div className="premium-empty" role="alert"><AlertCircle /><h3>Seu salão não carregou</h3><p>Não foi possível consultar seu plano e suas recompensas agora. Tente atualizar as informações.</p><Button variant="secondary" onClick={retry}><RefreshCw size={16} aria-hidden="true" /> Tentar novamente</Button></div>
      : !hub?.available ? <section className="immortals-preparing"><PremiumCrest compact /><div><h2>O Salão está sendo preparado.</h2><p>Esta nova área ainda não está disponível. Seus benefícios atuais e os detalhes da assinatura continuam na área Minha assinatura.</p><Link to="/assinatura" className="premium-primary-link">Minha assinatura <ArrowRight size={16} aria-hidden="true" /></Link></div></section>
      : <Tabs value={tab} onValueChange={value => onTab(value as ImmortalsTab)} className="immortals-tabs">
        <TabsList className="immortals-tab-list" aria-label="Áreas do Salão dos Imortais">
          <TabsTrigger value="salon" className="immortals-tab"><Crown size={17} aria-hidden="true" /> Seu salão</TabsTrigger>
          <TabsTrigger value="collection" className="immortals-tab"><Gem size={17} aria-hidden="true" /> Coleção</TabsTrigger>
          <TabsTrigger value="style" className="immortals-tab"><Palette size={17} aria-hidden="true" /> Seu estilo</TabsTrigger>
          <TabsTrigger value="readings" className="immortals-tab"><BookOpen size={17} aria-hidden="true" /> Leituras</TabsTrigger>
        </TabsList>

        <TabsContent value="salon" className="immortals-tab-content">
          {!paid && <section className="immortals-join"><div><h2>Seu próximo capítulo de apoiador.</h2><p>Com Eternal ou Sunshine, você ganha uma nova forma de viver a comunidade: recompensas por ciclo pago, uma coleção para escolher e personalização com a sua identidade.</p></div><Link to="/planos" className="premium-primary-link">Conhecer os planos <ArrowRight size={17} aria-hidden="true" /></Link></section>}
          <div className="premium-section-heading immortals-rewards-heading"><div><h2>Recompensas do ciclo</h2><p>{cycle ? `${brazilDate(cycle.startsAt)} a ${brazilDate(cycle.endsAt)}` : "As recompensas aparecem após a confirmação de um pagamento válido."}</p></div><Link to="/loja" className="immortals-balance"><Coins size={16} aria-hidden="true" /><span>Seu saldo <strong>{hub.balance.toLocaleString("pt-BR")}</strong></span></Link></div>

          {cycle ? <div className="immortals-rewards-grid">
            <article className="immortals-coins-reward"><div className="immortals-reward-icon"><Coins size={34} strokeWidth={1.3} aria-hidden="true" /></div><div><p className="immortals-small-title">Eternal Coins</p><h3>{cycle.coins.toLocaleString("pt-BR")} <span>neste ciclo</span></h3><p className="immortals-reward-copy">Uma nova escolha na loja começa aqui.</p></div>
              <div className="immortals-reward-action">{cycle.coinsAlreadyGranted > 0 && <p className="immortals-reward-note">{cycle.coinsAlreadyGranted.toLocaleString("pt-BR")} Coins já incluídas pelo bônus de ativação.</p>}
                <Button className="immortals-coin-button" disabled={busy || cycle.coinsClaimed || !cycle.available || cycle.coinsToClaim <= 0} onClick={() => onClaimCoins(cycle.id)}>{cycle.coinsClaimed || cycle.coinsToClaim <= 0 ? <><Check size={16} aria-hidden="true" /> Coins recebidas</> : !cycle.available ? "Ciclo encerrado" : busy ? "Confirmando…" : <>Resgatar {cycle.coinsToClaim.toLocaleString("pt-BR")} Coins <ArrowRight size={16} aria-hidden="true" /></>}</Button>
              </div>
            </article>
            <article className="immortals-choice-reward"><div className="immortals-reward-icon"><Gem size={34} strokeWidth={1.3} aria-hidden="true" /></div><div><p className="immortals-small-title">Sua escolha, seu cosmético</p><h3>{remaining} <span>{remaining === 1 ? "escolha disponível" : "escolhas disponíveis"}</span></h3><p className="immortals-reward-copy">{cycle.choicesUsed} de {cycle.choices} {cycle.choices === 1 ? "escolha utilizada" : "escolhas utilizadas"}.</p></div><div className="immortals-reward-action"><Button variant="outline" disabled={!canChoose} onClick={() => onTab("collection")}>{remaining === 0 ? <><Check size={16} aria-hidden="true" /> Escolhas concluídas</> : !cycle.available ? "Ciclo encerrado" : <>Escolher na coleção <ArrowRight size={16} aria-hidden="true" /></>}</Button></div></article>
          </div> : <section className="immortals-no-cycle"><Gift size={32} strokeWidth={1.4} aria-hidden="true" /><div><h3>{hub.subscription?.provider === "manual" ? "Seu acesso foi concedido pela equipe." : "Seu próximo ciclo começa com a confirmação."}</h3><p>{hub.subscription?.provider === "manual" ? "Você pode usar a personalização do seu plano. As recompensas mensais e o tempo de apoio são vinculados a pagamentos confirmados." : "Se você já pagou, consulte o status em Minha assinatura. As recompensas ficam disponíveis depois da confirmação."}</p><Link to="/assinatura" className="premium-text-link">Consultar minha assinatura <ArrowRight size={16} aria-hidden="true" /></Link></div></section>}

          {talents}
          <section className="immortals-loyalty" aria-labelledby="loyalty-title"><div className="premium-section-heading"><div><h2 id="loyalty-title">Seu legado na Eternal</h2><p>Meses de apoio se somam. Cada marco vira uma lembrança permanente.</p></div><div className="immortals-loyalty-total"><strong>{hub.loyalty.paidMonths}</strong><span>{hub.loyalty.paidMonths === 1 ? "mês de apoio" : "meses de apoio"}</span></div></div>
            <ol className="immortals-milestones">{hub.loyalty.milestones.map((item, index) => <li key={item.months} className={item.earned ? "is-earned" : ""}><div className="immortals-milestone-seal">{item.earned ? <Crown size={26} strokeWidth={1.4} aria-hidden="true" /> : <Gem size={23} strokeWidth={1.2} aria-hidden="true" />}<span>{index + 1}</span></div><h3>{item.title}</h3><p>{item.months} {item.months === 1 ? "mês" : "meses"} de apoio</p><span className="immortals-milestone-state">{item.earned ? <><Check size={12} aria-hidden="true" /> Conquistado</> : "A caminho"}</span></li>)}</ol>
            <p className="immortals-loyalty-note">{pendingMilestone ? `Faltam ${Math.max(0, pendingMilestone.months - hub.loyalty.paidMonths)} ${pendingMilestone.months - hub.loyalty.paidMonths === 1 ? "mês" : "meses"} de apoio para ${pendingMilestone.title}.` : milestone ? `Você alcançou ${milestone.title}. Obrigado por fazer parte desta história.` : "Sua jornada de apoio começa no primeiro pagamento confirmado."} O tempo já acumulado não zera ao fazer uma pausa.</p>
          </section>

          <section className="immortals-history" aria-labelledby="premium-history-title"><div className="premium-section-heading"><div><h2 id="premium-history-title">Seus últimos resgates</h2><p>As escolhas que já fazem parte da sua jornada.</p></div><History size={21} aria-hidden="true" /></div>
            {claimedHistory.length === 0 ? <p className="immortals-history-empty">Seu histórico começa no primeiro resgate. As recompensas confirmadas aparecerão aqui.</p> : <><ul>{(showHistory ? claimedHistory : claimedHistory.slice(0, 8)).map(item => <li key={item.id}><span className={`immortals-history-icon immortals-history-icon--${item.kind}`}>{item.kind === "coins" ? <Coins size={19} aria-hidden="true" /> : <Gem size={19} aria-hidden="true" />}</span><div><strong>{item.name}</strong><p>{brazilDate(item.createdAt)}</p></div>{item.kind === "coins" && item.amount !== null ? <span className="immortals-history-amount">+{item.amount.toLocaleString("pt-BR")}</span> : <Check size={16} className="immortals-history-check" aria-label="Resgatado" />}</li>)}</ul>{claimedHistory.length > 8 && <Button variant="ghost" className="mt-4" onClick={() => setShowHistory(value => !value)}>{showHistory ? "Mostrar menos" : "Ver mais resgates"}</Button>}</>}
          </section>
        </TabsContent>

        <TabsContent value="collection" className="immortals-tab-content">
          <div className="premium-section-heading"><div><h2>Escolha o que combina com você.</h2><p>Você vê o item e decide o que resgatar. Cada cosmético usa uma escolha do ciclo.</p></div>{cycle && <span className="immortals-choices-count"><Gem size={16} aria-hidden="true" /> {remaining} {remaining === 1 ? "escolha" : "escolhas"}</span>}</div>
          <div className="immortals-collection-toolbar"><div className="immortals-collection-filters" role="group" aria-label="Filtrar coleção">{([['all', 'Todos'], ['available', 'Para meu plano'], ['owned', 'Já resgatados']] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>)}</div><label className="immortals-collection-search"><Search size={16} aria-hidden="true" /><span className="sr-only">Buscar cosmético</span><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Buscar cosmético" maxLength={100} /></label></div>
          {collection.length ? <div className="immortals-cosmetic-grid">{collection.map(item => <article className={`immortals-cosmetic ${item.owned ? "is-owned" : ""}`} key={item.id}>
            <div className="immortals-cosmetic-preview"><CosmeticPreview kind={item.kind} name={item.name} preview={item.preview} animation={item.animation} mediaUrl={item.media_url} mediaPath={item.media_path} mediaType={item.media_type} effect={item.effect} slug={item.slug} frameCategory={item.frame_category} rarity={item.rarity} className="h-36" /><span className="immortals-cosmetic-rarity" style={{ color: RARITY_COLOR[item.rarity] ?? "#b6b2c6" }}>{RARITY_LABEL[item.rarity] ?? item.rarity}</span>{item.owned && <span className="immortals-cosmetic-owned" aria-label="Você já possui este cosmético"><CheckCircle2 size={18} aria-hidden="true" /></span>}</div>
            <div className="immortals-cosmetic-info"><p className="immortals-cosmetic-kind">{KIND_LABEL[item.kind] ?? item.kind} {item.requiredPlan === "eternal_sunshine" && <Sun size={12} aria-label="Eternal Sunshine" />}</p><h3>{item.name}</h3><p className="immortals-cosmetic-description">{item.description}</p>
              {item.owned ? <Link to="/personalizar" className="immortals-cosmetic-button">Na sua coleção <ArrowRight size={14} aria-hidden="true" /></Link> : !hasAccess(item) ? <Link to="/planos" className="immortals-cosmetic-button immortals-cosmetic-button--locked"><LockKeyhole size={13} aria-hidden="true" /> {item.requiredPlan === "eternal_sunshine" ? "Eternal Sunshine" : "Eternal"}</Link> : <button type="button" disabled={busy || !canChoose} className="immortals-cosmetic-button" onClick={() => setSelected(item)}>{!cycle ? "Aguarde um ciclo pago" : !cycle.available ? "Ciclo encerrado" : remaining <= 0 ? "Escolhas utilizadas" : "Escolher cosmético"}{canChoose && <ArrowRight size={14} aria-hidden="true" />}</button>}
            </div></article>)}</div> : <div className="premium-empty"><Gem aria-hidden="true" /><h3>{search ? "Nenhum cosmético encontrado" : filter === "owned" ? "Sua coleção está começando" : "Nenhum item disponível nesta seleção"}</h3><p>{search ? "Tente outro nome ou escolha um filtro diferente." : filter === "owned" ? "Seus resgates aparecerão aqui. Confira os itens disponíveis para o seu plano." : "O catálogo pode receber novidades. Tente novamente em outro momento."}</p>{(search || filter !== "all") && <Button variant="secondary" onClick={() => { setSearch(""); setFilter("all"); }}>Ver todos os cosméticos</Button>}</div>}
          <p className="immortals-collection-note">As escolhas são vinculadas ao ciclo pago e devem ser resgatadas dentro do período válido. Os cosméticos resgatados ficam no seu inventário.</p>
        </TabsContent>
        <TabsContent value="style" className="immortals-tab-content">{personalization}</TabsContent>
        <TabsContent value="readings" className="immortals-tab-content">{readings}</TabsContent>
      </Tabs>}

    <Dialog open={!!selected} onOpenChange={open => { if (!open && !busy) setSelected(null); }}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl" onEscapeKeyDown={event => { if (busy) event.preventDefault(); }} onInteractOutside={event => { if (busy) event.preventDefault(); }}>
        <DialogHeader className="pr-6 text-left"><DialogTitle>Escolher este cosmético?</DialogTitle><DialogDescription>Confira sua escolha antes de resgatar.</DialogDescription></DialogHeader>
        {notice?.kind === "error" && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm leading-relaxed">{notice.text}</p>}
        {selected && <><div className="overflow-hidden rounded-xl border border-border"><CosmeticPreview kind={selected.kind} name={selected.name} preview={selected.preview} animation={selected.animation} mediaUrl={selected.media_url} mediaPath={selected.media_path} mediaType={selected.media_type} effect={selected.effect} slug={selected.slug} frameCategory={selected.frame_category} rarity={selected.rarity} className="h-40" /></div><div><h3 className="text-lg font-semibold">{selected.name}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{selected.description}</p><p className="mt-4 text-sm">Este resgate usa <strong>1 das suas {remaining} {remaining === 1 ? "escolha disponível" : "escolhas disponíveis"}</strong> neste ciclo. Depois de confirmado, você pode equipar o item em Personalizar.</p></div><div className="grid gap-2 sm:grid-cols-2"><Button variant="outline" disabled={busy} onClick={() => setSelected(null)}>Voltar à coleção</Button><Button disabled={busy || !canChoose || !hasAccess(selected)} onClick={() => { if (cycle) void onClaimCosmetic(cycle.id, selected.id).then(success => { if (success) setSelected(null); }); }}>{busy ? "Resgatando…" : "Confirmar escolha"}</Button></div></>}
      </DialogContent>
    </Dialog>
  </div>;
}
