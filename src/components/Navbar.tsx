import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Search, Sparkles } from "lucide-react";

import { Logo } from "@/components/Logo";
import { UserMenu } from "@/components/UserMenu";
import { NotificationBell } from "@/components/NotificationBell";
import type { Profile } from "@/lib/types";
import { cn } from "@/lib/utils";

const links = [
  { to: "/inicio", label: "Início" },
  { to: "/feed", label: "Eternal Feed" },
  { to: "/explorar", label: "Explorar" },
  { to: "/atualizacoes", label: "Atualizações" },
  { to: "/ranking", label: "Ranking" },
  { to: "/faccoes", label: "Facções" },
  { to: "/favoritos", label: "Favoritos" },
  { to: "/historico", label: "Histórico" },
  { to: "/scans", label: "Scans" },
  { to: "/conquistas", label: "Conquistas" },
  { to: "/hall-da-fama", label: "Hall da Fama" },
] as const;

/** Barra de navegação superior (desktop e tablet). */
export function Navbar({ profile }: { profile?: Profile | null }) {
  const navigate = useNavigate();
  const [term, setTerm] = useState("");

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    navigate({ to: "/explorar", search: { q: term || undefined } });
  }

  return (
    <header className="sticky top-0 z-40 w-full min-w-0 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="flex h-14 w-full min-w-0 items-center gap-2 px-3 sm:h-[68px] sm:gap-4 sm:px-6">
        <Logo to="/inicio" className="shrink-0 xl:hidden" />

        <Link
          to="/me-surpreenda"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-primary/25 bg-primary/[0.09] px-2.5 py-2 text-sm font-semibold text-primary transition-all hover:border-primary/45 hover:bg-primary/[0.14] sm:px-3"
          aria-label="Abrir Me Surpreenda"
        >
          <Sparkles className="h-4 w-4" aria-hidden />
          <span className="hidden min-[480px]:inline">Me Surpreenda</span>
        </Link>

        <form onSubmit={submitSearch} className="hidden min-w-0 max-w-md flex-1 md:block" role="search">
          <label htmlFor="busca-topo" className="sr-only">
            Pesquisar obras
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <input
              id="busca-topo"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Pesquisar..."
              className="h-10 w-full rounded-xl border border-white/[0.08] bg-white/[0.035] pl-9 pr-3 text-sm transition-colors placeholder:text-muted-foreground/75 hover:border-white/[0.14] focus-visible:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </form>

        <div className={cn("ml-auto flex shrink-0 items-center gap-1.5")}>
          <NotificationBell {...(profile ? { userId: profile.id } : {})} />
          <UserMenu profile={profile ?? null} />
        </div>
      </div>
    </header>
  );
}
