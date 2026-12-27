import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useGlobalEventTheme } from "@/hooks/useGlobalEventTheme";
import {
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
  { to: "/vida", label: "Eternal Life", Icon: Orbit },
  { to: "/amigos", label: "Amigos e mensagens", Icon: UsersRound },
  { to: "/feed", label: "Eternal Feed", Icon: MessageSquare },
  { to: "/rpg", label: "Eternal RPG", Icon: Gem },
  { to: "/conquistas", label: "Conquistas", Icon: Trophy },
  { to: "/passe", label: "Passe de temporada", Icon: Ticket },
  { to: "/atualizacoes", label: "Eternal Radar", Icon: Radar },
  { to: "/ranking", label: "Ranking", Icon: Trophy },
  { to: "/awards", label: "The Eternal Awards", Icon: Medal },
  { to: "/sequencia", label: "Dragãozinho", Icon: Flame },
  { to: "/loja", label: "Loja & Baús", Icon: Package },
  { to: "/imortais", label: "Salão dos Imortais", Icon: Gem },
  { to: "/me-surpreenda", label: "Me Surpreenda", Icon: Sparkles },
  { to: "/historico", label: "Histórico", Icon: BookOpen },
  { to: "/hall-da-fama", label: "Hall da Fama", Icon: Crown },
  { to: "/apoiar", label: "Apoiar Eternal", Icon: HeartHandshake },
  { to: "/assinatura", label: "Minha assinatura", Icon: CreditCard },
] as const;

/** Guildas ganham acesso direto; Conquistas permanece em Mais sem aumentar a densidade da barra. */
export function MobileNav({ username }: { username?: string }) {
  const [more, setMore] = useState(false);
  const { data: theme } = useGlobalEventTheme();
  const brandName = theme?.brand_name?.trim() || "Eternal";
  return (
    <nav className="eternal-mobile-nav fixed inset-x-0 bottom-0 z-50 w-full border-t border-border bg-background/98 shadow-[0_-8px_28px_rgba(0,0,0,0.3)] backdrop-blur-xl xl:hidden" aria-label="Navegação inferior">
      {more && (
        <div id="mobile-more" className="absolute inset-x-0 bottom-full max-h-[70dvh] overflow-y-auto rounded-t-3xl border border-white/[0.08] bg-[#15121e]/[0.98] p-4 shadow-[0_-20px_60px_rgba(0,0,0,0.5)]" aria-label="Mais páginas">
          <div className="mx-auto mb-3 flex max-w-lg items-center justify-between">
            <span className="text-sm font-semibold">Mais páginas</span>
            <button type="button" onClick={() => setMore(false)} className="rounded-lg p-2" aria-label="Fechar menu"><X className="h-5 w-5" /></button>
          </div>
          <div className="mx-auto grid max-w-lg grid-cols-2 gap-2">
            {secondary.map(({ to, label, Icon }) => (
              <Link key={to} to={to} onClick={() => setMore(false)} className="flex min-h-12 items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3 text-sm transition-colors hover:border-violet-400/30 hover:bg-violet-500/[0.08]">
                <Icon className="h-4 w-4 text-primary" />{to === "/feed" ? brandName + " Feed" : to === "/apoiar" ? "Apoiar " + brandName : label}
              </Link>
            ))}
          </div>
        </div>
      )}
      <ul className="flex items-stretch justify-around pb-[env(safe-area-inset-bottom)]">
        {primary.map(({ to, label, Icon }) => (
          <li key={to} className="min-w-0 flex-1">
            <Link to={to} onClick={() => setMore(false)} className="flex h-[68px] min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-[9px] font-medium leading-none text-white/45 transition-colors min-[380px]:text-[10px]" activeProps={{ className: "bg-primary/10 text-primary" }}>
              <Icon className="h-5 w-5" aria-hidden /><span className="truncate">{label}</span>
            </Link>
          </li>
        ))}
        <li className="min-w-0 flex-1">
          <Link {...(username ? { to: "/perfil/$username" as const, params: { username } } : { to: "/perfil" as const })} onClick={() => setMore(false)} className="flex h-[68px] min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-[9px] font-medium leading-none text-white/45 transition-colors min-[380px]:text-[10px]" activeProps={{ className: "text-primary-foreground" }}>
            <User className="h-5 w-5" aria-hidden /><span className="max-w-full truncate">Perfil</span>
          </Link>
        </li>
        <li className="min-w-0 flex-1">
          <button type="button" aria-expanded={more} aria-controls="mobile-more" onClick={() => setMore(!more)} className="flex h-[68px] w-full min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-[9px] font-medium leading-none text-white/45 transition-colors min-[380px]:text-[10px]">
            <MoreHorizontal className="h-5 w-5" aria-hidden /><span className="max-w-full truncate">Mais</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
