import { GuildMark } from "./guilds/GuildTag";
import { useState, type ReactNode } from "react";
import { GuildAdmission, GuildEditor, GuildProgress, GuildQuarters, GuildWar } from "@/components/guilds/GuildPanels";
import { levelOf, modes, type GuildControls } from "@/lib/guilds";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Check, Compass, Gift, LockKeyhole, Shield, Swords, Target, Trophy, Users } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { FactionEmblem } from "@/components/FactionEmblem";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/common/EButton";
import type { Faction, FactionMembership, FactionTopMember, FactionWithStats } from "@/lib/faction-api";

export type FactionTab = "base" | "orders" | "missions" | "season" | "rewards";
export type MembershipState = "loading" | "error" | "ready";
const tabs = [
  { id: "base", label: "Quartel", icon: Shield },
  { id: "orders", label: "Guildas", icon: Compass },
  { id: "missions", label: "Missões", icon: Target },
  { id: "season", label: "Guerra", icon: Swords },
  { id: "rewards", label: "Prêmios", icon: Gift },
] as const;
const number = (value: number) => value.toLocaleString("pt-BR");
type Props = {
  factions: FactionWithStats[]; membership: FactionMembership | null; membershipState: MembershipState;
  loading: boolean; loadError: boolean; statsAvailable: boolean;
  tab: FactionTab; onTab: (tab: FactionTab) => void;
  selectedSlug: string | null; onSelect: (slug: string) => void;
  roster: FactionTopMember[]; rosterState: MembershipState; retryRoster: () => void;
  retry: () => void; onJoin: (slug: string) => Promise<unknown>; joining: boolean;
  joinError: string | null; resetJoinError: () => void; joinedMessage: string | null;
  warContent: ReactNode; guild?: GuildControls;
};
export function FactionHub(props: Props) {
  const { factions, membership, membershipState, loading, loadError, statsAvailable, tab, onTab, selectedSlug, onSelect, roster, rosterState, retryRoster, retry, joining, joinError, resetJoinError, joinedMessage, warContent } = props;
  const guild = props.guild;
  const [search,setSearch]=useState("");
  const matches = factions.filter(f=>[f.name,f.guild_tag??"",f.short_name].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  const priority = (slug:string) => guild?.center?.inbox?.[slug]==="invite"?2:guild?.center?.inbox?.[slug]==="request"?1:0;
  matches.sort((a,b)=>priority(b.slug)-priority(a.slug));
  const [confirmSlug, setConfirmSlug] = useState<string | null>(null);
  const myFaction = factions.find((faction) => faction.slug === membership?.faction_slug);
  const confirmFaction = factions.find((faction) => faction.slug === confirmSlug);
  const canJoin = membershipState === "ready" && !membership && !joinedMessage && !loading && !loadError;
  function openJoin(slug: string) {
    if (!canJoin || joining) return;
    resetJoinError(); setConfirmSlug(slug);
  }
  async function confirmJoin() {
    if (!confirmFaction || !canJoin || joining) return;
    try { await props.onJoin(confirmFaction.slug); setConfirmSlug(null); }
    catch { /* The authoritative mutation error is displayed below. */ }
  }
  return <div className="mx-auto w-full min-w-0 max-w-6xl space-y-5 px-3 pb-28 pt-5 sm:px-6 sm:pt-8 xl:pb-10">
    <section data-weave={myFaction?.guild_style?.pattern} data-banner={myFaction?.banner} className="guild-banner overflow-hidden rounded-[1.5rem] border border-primary/25 p-4 sm:p-7" style={myFaction ? { borderColor: myFaction.accent_color + "66" } : undefined}>
      <div className="flex min-w-0 flex-wrap items-center gap-3 sm:gap-4">
        {myFaction ? <FactionEmblem faction={myFaction} className="h-14 w-14 sm:h-20 sm:w-20" /> : <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-primary/25 bg-primary/10 text-primary sm:h-20 sm:w-20"><Swords className="h-8 w-8" aria-hidden /></span>}
        <div className="min-w-0 flex-1 basis-40"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-violet-200">Comunidade · Eternal Reading</p>
          <h1 className="mt-1 break-words text-2xl font-black sm:text-4xl">Guildas Eternal</h1>
          <p className="mt-1 break-words text-sm text-slate-200">{myFaction?.guild_tag && <><GuildMark faction={myFaction}/> </>}{myFaction ? "Minha guilda · " + myFaction.name : membershipState === "ready" && !membership ? "Funde uma guilda ou encontre leitores para a próxima temporada." : "Sua central de guildas, missões e temporadas."}</p>
        </div>

      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-100">
        <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4 text-primary" aria-hidden />{statsAvailable ? number(factions.reduce((sum, f) => sum + f.memberCount, 0)) + " membros" : "Comunidade"}</span>
        <span>{!loading && !loadError ? factions.length + " guildas ativas" : "Guildas"}</span><span>Participação gratuita</span>
      </div>
    </section>
    {guild?.failed && (tab==="orders"||tab==="base")&&<div role="alert" className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">A central de guildas está indisponível.<Button variant="outline" onClick={guild.retry}>Recarregar central</Button></div>}
    {joinedMessage && <p role="status" className="rounded-xl border border-emerald-400/25 bg-emerald-400/5 p-3 text-sm font-semibold text-emerald-300">{joinedMessage}</p>}
    {membershipState === "error" && <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-3 text-sm text-muted-foreground">Não foi possível verificar sua guilda. <Button type="button" size="sm" variant="outline" onClick={retry}>Tentar novamente</Button></div>}
    <nav aria-label="Seções das guildas" className="grid grid-cols-5 gap-1 rounded-2xl border border-border bg-card p-1.5 sm:gap-2 sm:p-2">
      {tabs.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => onTab(id)}
        className={`flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-0.5 py-2 text-[10px] font-semibold leading-tight transition-colors sm:flex-row sm:gap-2 sm:text-sm ${tab === id ? "bg-primary/15 text-primary ring-1 ring-inset ring-primary/30" : "text-muted-foreground hover:bg-secondary"}`}><Icon className="h-5 w-5 shrink-0" aria-hidden />{label}</button>)}
    </nav>
    {loadError ? <section role="alert" className="rounded-2xl border border-border bg-card p-5 text-center"><p className="font-semibold">Não foi possível carregar as guildas.</p><Button className="mt-3" variant="outline" onClick={retry}>Tentar novamente</Button></section> : loading ? <div role="status" aria-label="Carregando guildas" className="grid gap-3 sm:grid-cols-2">{[0,1].map(i => <div key={i} className="h-40 animate-pulse rounded-2xl bg-card" />)}</div> : <>
      {tab === "base" && (myFaction && membership ? <div className="space-y-4">
        <section className="rounded-2xl border bg-gradient-to-br from-card to-background p-4 sm:p-6" style={{ borderColor: myFaction.accent_color + "55" }}>
          <div className="flex items-start gap-3"><FactionEmblem faction={myFaction} className="h-14 w-14" /><div className="min-w-0"><p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Minha guilda</p><h2 className="break-words text-xl font-black">{myFaction.name}</h2><p className="mt-1 break-words text-sm italic" style={{ color: myFaction.accent_color }}>{myFaction.official===false ? myFaction.description : myFaction.motto}</p>{myFaction.official===false && myFaction.motto !== "["+myFaction.guild_tag+"] · "+myFaction.name && <p className="mt-2 break-words text-xs">{myFaction.motto}</p>}</div></div>
          {guild?.center?.slug===myFaction.slug&&<GuildProgress guild={guild} f={myFaction}/>}
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3"><Stat label="Seus pontos totais" value={number(membership.contribution_points)} /><Stat label="Membros da guilda" value={statsAvailable ? number(myFaction.memberCount) : "—"} /><Stat label="Contribuição da guilda" value={statsAvailable ? number(myFaction.points) : "—"} /></div>
          <p className="mt-3 text-xs text-muted-foreground">Pontos acumulados da guilda. A pontuação da temporada é exibida na Guerra.</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2"><Button type="button" onClick={() => onTab("missions")} className="min-h-11"><Target className="h-4 w-4" /> Ver minhas missões <ArrowRight className="h-4 w-4" /></Button><Link to="/explorar" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border px-3 text-sm font-semibold hover:bg-secondary"><BookOpen className="h-4 w-4" /> Ler e contribuir</Link></div>
        </section>
        {guild&&<GuildQuarters key={myFaction.slug} guild={guild} f={myFaction}/>}
        <Roster faction={myFaction} roster={roster} state={rosterState} retry={retryRoster} />
        <details className="rounded-2xl border border-border bg-card p-4"><summary className="cursor-pointer font-bold">{myFaction.official===false?"Regras da guilda":"Crônica da minha guilda"}</summary><Lore faction={myFaction} /></details>
      </div> : <section className="rounded-2xl border border-primary/20 bg-card p-5 sm:p-6"><h2 className="text-xl font-black">{membership ? "Sua guilda não está no catálogo atual" : "Seu quartel começa aqui"}</h2><p className="mt-2 text-sm text-muted-foreground">{membership ? "Sua filiação permanece registrada. Entre em contato com a equipe se precisar de ajuda." : "Entre em uma guilda para transformar suas leituras verificadas em contribuição coletiva."}</p><Button type="button" className="mt-4" onClick={() => onTab("orders")}>Conhecer as guildas <ArrowRight className="h-4 w-4" /></Button><HowItWorks /></section>)}
      {tab === "orders" && <section className="space-y-4">
        <div><h2 className="text-xl font-black">{membership ? "As guildas da Eternal" : "Escolha sua guilda"}</h2><p className="mt-1 text-sm text-muted-foreground">{membership ? "Conheça as outras guildas, suas histórias e membros." : "Encontre sua equipe por nome ou sigla. Convites aparecem primeiro."}</p></div>
        <div className="flex flex-wrap gap-3"><input aria-label="Pesquisar guildas" className="min-w-0 flex-1 basis-48 rounded-xl border border-border bg-card px-4 py-2" placeholder="Nome ou sigla" value={search} onChange={e=>setSearch(e.target.value)}/>
        {guild?.center && canJoin&&<GuildEditor guild={guild}/>}</div>
        {!membership && <HowItWorks />}
        {!matches.length && <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">Nenhuma guilda encontrada.</p>}
        <div className="grid gap-3 sm:grid-cols-2">{matches.map(faction => {
          const belongs = membership?.faction_slug === faction.slug, active = selectedSlug === faction.slug;
          return <article key={faction.slug} className="min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5" style={{ borderColor: faction.accent_color + "55", backgroundImage: "linear-gradient(145deg," + faction.accent_color + "16,transparent 55%)" }}>
            <div className="flex items-start gap-3"><FactionEmblem faction={faction} className="h-12 w-12 sm:h-14 sm:w-14" /><div className="min-w-0 flex-1"><h3 className="break-words text-lg font-black">{faction.name}</h3><p className="mt-1 break-words text-xs italic" style={{ color: faction.accent_color }}>{faction.motto === "["+faction.guild_tag+"] · "+faction.name ? null : faction.motto}</p>{belongs && <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-emerald-300"><Check className="h-3.5 w-3.5" /> Sua guilda</span>}</div></div>
            {faction.guild_tag&&<div className="guild-banner mt-3 rounded-xl px-3 py-2 text-xs font-semibold" data-weave={faction.guild_style?.pattern} data-banner={faction.banner}><GuildMark faction={faction}/> · Nv. {levelOf(faction.guild_xp??0)} · {faction.official?"Oficial · ":""}{modes[faction.admission??"open"]}</div>}
            <p className="mt-3 break-words text-sm leading-relaxed text-muted-foreground">{faction.description}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">{(faction.virtues ?? []).map(virtue => <span key={virtue} className="rounded-full border px-2 py-1 text-[10px]" style={{ borderColor: faction.accent_color + "55", color: faction.accent_color }}>{virtue}</span>)}</div>
            <div className="mt-4 grid grid-cols-2 gap-2"><Stat label="Membros" value={statsAvailable ? number(faction.memberCount) : "—"} /><Stat label="Pontos totais" value={statsAvailable ? number(faction.points) : "—"} /></div>
            <details className="mt-4 rounded-xl border border-border/70 bg-background/30 p-3"><summary className="cursor-pointer text-sm font-semibold">{faction.official===false?"Regras da guilda":"Crônica de origem"}</summary><Lore faction={faction} /></details>
            <div className="mt-3 grid gap-2">{canJoin && (guild && faction.guild_tag ? <GuildAdmission guild={guild} f={faction} join={()=>openJoin(faction.slug)}/> : <Button type="button" className="min-h-11 w-full" disabled={joining} onClick={() => openJoin(faction.slug)}><Shield className="h-4 w-4" /> Entrar em {faction.short_name}</Button>)}<Button type="button" variant="outline" className="min-h-11 w-full" aria-expanded={active} onClick={() => onSelect(faction.slug)}>{active ? "Ocultar membros" : "Ver membros"}</Button></div>
            {active && <div className="mt-3"><Roster faction={faction} roster={roster} state={rosterState} retry={retryRoster} /></div>}
          </article>;
        })}</div>
        {membership && <p className="flex items-center gap-2 rounded-xl border border-border p-3 text-xs text-muted-foreground"><LockKeyhole className="h-4 w-4 shrink-0" /> Para trocar de guilda, abra Quartel e depois Gestão.</p>}
        {membershipState === "loading" && <p role="status" className="text-xs text-muted-foreground">Verificando sua filiação antes de habilitar a entrada.</p>}
      </section>}
      {(tab === "missions" || tab === "season" || tab === "rewards") && <section className="min-w-0 space-y-4">
        {guild && tab==="season" && <GuildWar slug={membership?.faction_slug}/>}
        {membershipState === "ready" && !membership && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary/5 p-3"><p className="min-w-0 flex-1 basis-40 text-sm">Conheça a Guerra e os prêmios antes de escolher sua guilda.</p><Button type="button" size="sm" onClick={() => onTab("orders")}>Escolher guilda</Button></div>}{warContent}
      </section>}
    </>}
    <Dialog open={!!confirmFaction} onOpenChange={open => { if (!open && !joining) { setConfirmSlug(null); resetJoinError(); } }}>
      <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl p-5">
        <DialogTitle>Confirmar sua guilda</DialogTitle><DialogDescription>A entrada é gratuita. Você participa de uma guilda por vez. Seus pontos ficam com a equipe ao sair.</DialogDescription>
        {confirmFaction && <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-3"><FactionEmblem faction={confirmFaction} className="h-12 w-12" /><div className="min-w-0"><p className="break-words font-black">{confirmFaction.name}</p><p className="break-words text-xs text-muted-foreground">{confirmFaction.motto}</p></div></div>}
        {joinError && <p role="alert" className="text-sm text-destructive">{joinError}</p>}
        <div className="grid gap-2 sm:grid-cols-2"><Button type="button" variant="outline" disabled={joining} onClick={() => { setConfirmSlug(null); resetJoinError(); }}>Cancelar</Button><Button type="button" disabled={joining || !canJoin} onClick={() => void confirmJoin()}>{joining ? "Confirmando..." : "Confirmar entrada"}</Button></div>
      </DialogContent>
    </Dialog>
  </div>;
}
function Stat({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0 rounded-xl border border-border/70 bg-background/30 p-2.5 sm:p-3"><p className="break-words text-lg font-black tabular-nums">{value}</p><p className="mt-0.5 text-[10px] text-muted-foreground sm:text-xs">{label}</p></div>;
}
function HowItWorks() {
  return <div className="mt-3 grid gap-2 rounded-2xl border border-primary/15 bg-primary/5 p-3 sm:grid-cols-3">{[{ title: "1. Escolha", text: "Entre gratuitamente em uma guilda.", icon: Shield }, { title: "2. Leia", text: "Cada novo capítulo validado soma 10 pontos à sua guilda.", icon: BookOpen }, { title: "3. Contribua", text: "Missões e temporadas valem prêmios conforme as regras.", icon: Trophy }].map(({ title, text, icon: Icon }) => <div key={title} className="flex items-start gap-2 p-1"><Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><div><strong className="text-sm">{title}</strong><p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{text}</p></div></div>)}</div>;
}
function Lore({ faction }: { faction: Faction }) {
  return <div className="mt-3 space-y-3"><p className="text-[10px] font-bold uppercase tracking-wider text-primary">{faction.official===false?"Regras":"Crônica oficial"}</p><p className="whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground">{faction.lore || faction.description}</p><div className="rounded-xl border border-border bg-background/30 p-3"><p className="text-xs text-muted-foreground">Fundador(a)</p><p className="mt-1 break-words font-semibold">{faction.founder || "Fundador desconhecido"}</p><p className="text-xs text-muted-foreground">{faction.founder_title}</p></div></div>;
}
function Roster({ faction, roster, state, retry }: { faction: Faction; roster: FactionTopMember[]; state: MembershipState; retry: () => void }) {
  return <section aria-label={"Membros de " + faction.name} className="rounded-2xl border border-border bg-card p-3 sm:p-5">
    <div className="flex items-center gap-2"><Users className="h-5 w-5 text-primary" /><h2 className="font-bold">Companheiros de guilda</h2></div><p className="mt-1 text-xs text-muted-foreground">{faction.name} · maiores contribuições acumuladas</p>
    {state === "loading" ? <p role="status" className="mt-3 text-sm text-muted-foreground">Carregando membros...</p> : state === "error" ? <div role="alert" className="mt-3 text-sm">Não foi possível carregar os membros. <button type="button" className="font-semibold text-primary underline" onClick={retry}>Tentar novamente</button></div> : roster.length ? <ol className="mt-4 space-y-2">{roster.map((member, index) => <li key={member.user_id}><Link to="/perfil/$username" params={{ username: member.username }} className="flex min-w-0 items-center gap-2 rounded-xl border border-border/60 p-2.5 hover:bg-secondary"><span className="w-4 shrink-0 text-center text-xs text-muted-foreground">{index+1}</span><UserAvatar userId={member.user_id} username={member.username} avatarPath={member.avatar_path} avatarUrl={member.avatar_url} size={32} /><span className="min-w-0 flex-1"><strong className="block truncate text-sm">{member.display_name || member.username}</strong><span className="text-xs text-muted-foreground">Nv. {member.level}</span></span><span className="shrink-0 text-xs font-bold tabular-nums" style={{ color: faction.accent_color }}>{number(member.contribution_points)} pts</span></Link></li>)}</ol> : <p className="mt-4 text-sm text-muted-foreground">Ainda não há membros registrados neste ranking.</p>}
  </section>;
}
