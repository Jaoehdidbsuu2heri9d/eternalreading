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
    <header className="sticky top-0 z-40 w-full min-w-0 border-b border-white/[.07] bg-background/75 shadow-[0_10px_35px_-28px_rgba(0,0,0,.9)] backdrop-blur-2xl">
      <div className="mx-auto flex h-14 w-full min-w-0 max-w-7xl items-center gap-2 px-3 sm:h-16 sm:gap-4 sm:px-4">
        <Logo to="/inicio" className="shrink-0" />

        <nav className="hidden items-center gap-1 xl:flex" aria-label="Navegação principal">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="rounded-xl px-2.5 py-2 text-[13px] font-medium text-muted-foreground transition-all duration-200 hover:bg-white/[.06] hover:text-foreground"
              activeProps={{ className: "rounded-xl bg-primary/12 px-2.5 py-2 text-[13px] font-semibold text-primary shadow-[inset_0_0_0_1px_oklch(0.58_0.235_300_/_18%)]" }}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <Link
          to="/me-surpreenda"
          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-primary/30 bg-primary/10 px-2 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/15 sm:gap-1.5 sm:px-3"
          aria-label="Abrir Me Surpreenda"
        >
          <Sparkles className="h-4 w-4" aria-hidden />
          <span className="hidden min-[480px]:inline">Me Surpreenda</span>
        </Link>

        <form onSubmit={submitSearch} className="hidden 2xl:block" role="search">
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
              className="h-10 w-56 rounded-xl border border-white/10 bg-white/[.04] pl-9 pr-3 text-sm placeholder:text-muted-foreground transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:bg-white/[.07]"
            />
          </div>
        </form>

        <div className={cn("flex shrink-0 items-center gap-1", "ml-auto lg:ml-0")}>
          <NotificationBell {...(profile ? { userId: profile.id } : {})} />
          <UserMenu profile={profile ?? null} />
        </div>
      </div>
    </header>
  );
}
