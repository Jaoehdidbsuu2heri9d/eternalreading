import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useGlobalEventTheme } from "@/hooks/useGlobalEventTheme";
import {
  Bell,
  BookOpen,
  Radar,
  Compass,
  CreditCard,
  Crown,
  Ticket,
  Medal,
  Flame,
  Gem,
  LibraryBig,
  HeartHandshake,
  Home,
  MessageSquare,
  UsersRound,
  Orbit,
  MoreHorizontal,
  Package,
  Sparkles,
  Swords,
  Trophy,
  User,
  X,
} from "lucide-react";

const primary = [
  { to: "/inicio", label: "Início", Icon: Home },
  { to: "/explorar", label: "Explorar", Icon: Compass },
  { to: "/favoritos", label: "Biblioteca", Icon: LibraryBig },
  { to: "/faccoes", label: "Guildas", Icon: Swords },
] as const;

const secondary = [
  {
    label: "Leitura",
    items: [
      { to: "/atualizacoes", label: "Lançamentos", Icon: Radar },
      { to: "/historico", label: "Histórico", Icon: BookOpen },
      { to: "/me-surpreenda", label: "Me Surpreenda", Icon: Sparkles },
      { to: "/pulse", label: "Notícias e correio", Icon: Bell },
    ],
  },
  {
    label: "Comunidade",
    items: [
      { to: "/amigos", label: "Amigos e mensagens", Icon: UsersRound },
      { to: "/feed", label: "Eternal Feed", Icon: MessageSquare },
      { to: "/vida", label: "Eternal Life", Icon: Orbit },
      { to: "/ranking", label: "Ranking", Icon: Trophy },
      { to: "/awards", label: "The Eternal Awards", Icon: Medal },
      { to: "/hall-da-fama", label: "Hall da Fama", Icon: Crown },
    ],
  },
  {
    label: "Jornada",
    items: [
      { to: "/atividade", label: "Primeira Era", Icon: Sparkles },
      { to: "/rpg", label: "Eternal RPG", Icon: Gem },
      { to: "/conquistas", label: "Conquistas", Icon: Trophy },
      { to: "/passe", label: "Passe de temporada", Icon: Ticket },
      { to: "/sequencia", label: "Dragãozinho", Icon: Flame },
    ],
  },
  {
    label: "Loja e apoio",
    items: [
      { to: "/loja", label: "Loja & Baús", Icon: Package },
      { to: "/imortais", label: "Salão dos Imortais", Icon: Gem },
      { to: "/assinatura", label: "Minha assinatura", Icon: CreditCard },
      { to: "/apoiar", label: "Apoiar Eternal", Icon: HeartHandshake },
    ],
  },
] as const;

/** Guildas ganham acesso direto; Conquistas permanece em Mais sem aumentar a densidade da barra. */
export function MobileNav({ username }: { username?: string }) {
  const [more, setMore] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!more) return;
    close.current?.focus({ preventScroll: true });
    function dismiss(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMore(false);
        trigger.current?.focus();
      }
    }
    function outside(event: Event) {
      if (event.target instanceof Node && !nav.current?.contains(event.target)) setMore(false);
    }
    const wide = window.matchMedia("(min-width: 1280px)");
    function resize() { if (wide.matches) setMore(false); }
    wide.addEventListener("change", resize);
    document.addEventListener("keydown", dismiss);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      wide.removeEventListener("change", resize);
      document.removeEventListener("keydown", dismiss);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [more]);
  const { data: theme } = useGlobalEventTheme();
  const brandName = theme?.brand_name?.trim() || "Eternal";
  return (
    <nav ref={nav} className="eternal-mobile-nav fixed inset-x-0 bottom-0 z-50 w-full border-t border-border bg-background/98 shadow-[0_-8px_28px_rgba(0,0,0,0.3)] backdrop-blur-xl xl:hidden" aria-label="Navegação inferior">
      {more && (
        <div id="mobile-more" className="absolute inset-x-0 bottom-full max-h-[min(76dvh,calc(100dvh-9rem))] overflow-y-auto overscroll-contain rounded-t-3xl border border-white/[0.08] bg-popover p-3 shadow-[0_-20px_60px_rgba(0,0,0,0.5)]" aria-label="Mais páginas">
          <div className="sticky -top-3 z-10 mx-auto flex max-w-2xl items-center justify-between bg-popover">
            <span className="text-sm font-semibold">Mais páginas</span>
            <button ref={close} type="button" onClick={() => { setMore(false); trigger.current?.focus(); }} className="rounded-lg p-3" aria-label="Fechar menu"><X className="h-5 w-5" /></button>
          </div>
          <div className="mx-auto max-w-2xl space-y-4 pb-1">
            {secondary.map(group => (
              <section key={group.label}>
                <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{group.label}</h2>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {group.items.map(({ to, label, Icon }) => (
                    <Link key={to} to={to} onClick={() => setMore(false)}
                      className="flex min-h-12 min-w-0 items-center gap-2 rounded-xl bg-secondary/60 px-2.5 py-2 text-[13px] font-medium leading-tight transition-colors hover:bg-secondary aria-[current=page]:bg-primary/15">
                      <Icon className="size-4 shrink-0 text-primary" aria-hidden />
                      <span className="min-w-0 break-words">{to === "/feed" ? brandName + " Feed" : to === "/apoiar" ? "Apoiar " + brandName : label}</span>
                    </Link>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
      <ul className="flex items-stretch justify-around">
        {primary.map(({ to, label, Icon }) => (
          <li key={to} className="min-w-0 flex-1">
            <Link to={to} onClick={() => setMore(false)} className="flex h-16 min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-[10px] font-medium leading-none text-muted-foreground transition-colors min-[390px]:text-[11px]" activeProps={{ className: "bg-primary/10 text-primary" }}>
              <Icon className="h-5 w-5" aria-hidden /><span className="max-w-full truncate">{label}</span>
            </Link>
          </li>
        ))}
        <li className="min-w-0 flex-1">
          <Link {...(username ? { to: "/perfil/$username" as const, params: { username } } : { to: "/perfil" as const })} onClick={() => setMore(false)} className="flex h-16 min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-[10px] font-medium leading-none text-muted-foreground transition-colors min-[390px]:text-[11px]" activeProps={{ className: "bg-primary/10 text-primary" }}>
            <User className="h-5 w-5" aria-hidden /><span className="max-w-full truncate">Perfil</span>
          </Link>
        </li>
        <li className="min-w-0 flex-1">
          <button ref={trigger} type="button" aria-expanded={more} aria-controls="mobile-more" onClick={() => setMore(!more)} className="flex h-16 w-full min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-[10px] font-medium leading-none text-muted-foreground transition-colors min-[390px]:text-[11px]">
            <MoreHorizontal className="h-5 w-5" aria-hidden /><span className="max-w-full truncate">Mais</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
