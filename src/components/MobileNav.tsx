import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { BookOpen, Clock, Compass, Crown, Flame, Heart, HeartHandshake, Home, MessageSquare, MoreHorizontal, Sparkles, Swords, Trophy, User, X } from "lucide-react";

const primary = [
  { to: "/inicio", label: "Início", Icon: Home },
  { to: "/explorar", label: "Explorar", Icon: Compass },
  { to: "/favoritos", label: "Favoritos", Icon: Heart },
  { to: "/conquistas", label: "Conquistas", Icon: Trophy },
] as const;

const secondary = [
  { to: "/feed", label: "Eternal Feed", Icon: MessageSquare },
  { to: "/conquistas", label: "Conquistas", Icon: Trophy },
  { to: "/atualizacoes", label: "Atualizações", Icon: Clock },
  { to: "/ranking", label: "Ranking", Icon: Trophy },
  { to: "/faccoes", label: "Facções", Icon: Swords },
  { to: "/sequencia", label: "Dragãozinho", Icon: Flame },
  { to: "/me-surpreenda", label: "Me Surpreenda", Icon: Sparkles },
  { to: "/historico", label: "Histórico", Icon: BookOpen },
  { to: "/hall-da-fama", label: "Hall da Fama", Icon: Crown },
  { to: "/apoiar", label: "Apoiar Eternal", Icon: HeartHandshake },
] as const;

/** Barra acessível: conquistas ficam sempre visíveis, inclusive em telas de 320px. */
export function MobileNav({ username }: { username?: string }) {
  const [more, setMore] = useState(false);
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 w-full border-t border-white/[.09] bg-background/82 shadow-[0_-16px_44px_-24px_rgba(0,0,0,.85)] backdrop-blur-2xl xl:hidden" aria-label="Navegação inferior">
      {more && (
        <div id="mobile-more" className="eternal-glass absolute inset-x-3 bottom-full mb-3 max-h-[70dvh] overflow-y-auto rounded-3xl p-4 shadow-2xl" aria-label="Mais páginas">
          <div className="mx-auto mb-3 flex max-w-lg items-center justify-between">
            <span className="text-sm font-semibold">Mais páginas</span>
            <button type="button" onClick={() => setMore(false)} className="rounded-lg p-2" aria-label="Fechar menu"><X className="h-5 w-5" /></button>
          </div>
          <div className="mx-auto grid max-w-lg grid-cols-2 gap-2">
            {secondary.map(({ to, label, Icon }) => (
              <Link key={to} to={to} onClick={() => setMore(false)} className="flex items-center gap-2 rounded-xl border border-white/[.08] bg-white/[.025] p-3 text-sm transition-all hover:border-primary/35 hover:bg-primary/[.07]">
                <Icon className="h-4 w-4 text-primary" />{label}
              </Link>
            ))}
          </div>
        </div>
      )}
      <ul className="flex items-stretch justify-around pb-[env(safe-area-inset-bottom)]">
        {primary.map(({ to, label, Icon }) => (
          <li key={to} className="min-w-0 flex-1">
            <Link to={to} onClick={() => setMore(false)} className="flex h-16 min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-[9px] leading-none text-muted-foreground transition-all duration-200 min-[380px]:text-[10px]" activeProps={{ className: "flex h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-2xl bg-primary/10 px-0.5 text-[9px] font-semibold leading-none text-primary min-[380px]:text-[10px]" }}>
              <Icon className="h-5 w-5" aria-hidden /><span className="truncate">{label}</span>
            </Link>
          </li>
        ))}
        <li className="min-w-0 flex-1">
          <Link to="/perfil/$username" params={{ username: username ?? "" }} onClick={() => setMore(false)} className="flex h-16 min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-[9px] leading-none text-muted-foreground transition-colors min-[380px]:text-[10px]" activeProps={{ className: "text-primary-foreground" }}>
            <User className="h-5 w-5" aria-hidden /><span className="max-w-full truncate">Perfil</span>
          </Link>
        </li>
        <li className="min-w-0 flex-1">
          <button type="button" aria-expanded={more} aria-controls="mobile-more" onClick={() => setMore(!more)} className="flex h-16 w-full min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-[9px] leading-none text-muted-foreground min-[380px]:text-[10px]">
            <MoreHorizontal className="h-5 w-5" aria-hidden /><span className="max-w-full truncate">Mais</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
