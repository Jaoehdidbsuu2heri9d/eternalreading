import { useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { ArrowRight, Search, X } from "lucide-react";

import { Logo } from "@/components/Logo";
import { UserMenu } from "@/components/UserMenu";
import { NotificationBell } from "@/components/NotificationBell";
import type { Profile } from "@/lib/types";



function focusSearch(input: HTMLInputElement | null) { input?.focus(); }
// Link de guildas preservado na navegação desktop, agora apresentado pela sidebar: { to: "/faccoes", label: "Guildas" }
export function Navbar({ profile }: { profile?: Profile | null }) {
  const navigate = useNavigate();
  const [term, setTerm] = useState("");

  const [searching, setSearching] = useState(false);
  const searchButton = useRef<HTMLButtonElement>(null);

  function closeSearch() {
    setSearching(false);
    searchButton.current?.focus();
  }

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    setSearching(false);
    navigate({ to: "/explorar", search: { q: term.trim() || undefined } });
  }

  return (
    <header className="eternal-app-topbar sticky top-0 z-40 w-full min-w-0 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="flex h-14 w-full min-w-0 items-center gap-2 px-3 sm:h-[68px] sm:gap-4 sm:px-6">
        <Logo to="/inicio" className="max-w-[44vw] sm:max-w-[210px] xl:hidden" />
        <button
          type="button"
          ref={searchButton}
          aria-label={searching ? "Fechar pesquisa" : "Pesquisar obras"}
          aria-expanded={searching}
          aria-controls="pesquisa-principal"
          onClick={() => setSearching(!searching)}
          className="ml-auto grid size-11 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-secondary md:hidden"
        >
          {searching ? <X size={20} /> : <Search size={20} />}
        </button>
        <form
          id="pesquisa-principal"
          onSubmit={submitSearch}
          onBlur={e => { if (e.relatedTarget !== searchButton.current && !e.currentTarget.contains(e.relatedTarget)) setSearching(false); }}
          onKeyDown={(event) => { if (event.key === "Escape") closeSearch(); }}
          role="search"
          className={`${searching ? "absolute inset-x-0 top-full border-b border-border bg-background p-3" : "hidden"} min-w-0 flex-1 md:static md:block md:max-w-xl md:border-0 md:bg-transparent md:p-0`}
        >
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
              ref={searching ? focusSearch : undefined}
              type="search"
              enterKeyHint="search"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Buscar obras por título"
              className="h-11 w-full rounded-xl border border-white/[0.08] bg-white/[0.035] pl-9 pr-12 text-base md:pr-3 md:text-sm transition-colors placeholder:text-muted-foreground/75 hover:border-white/[0.14] focus-visible:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <button type="submit" aria-label="Buscar no catálogo" className="absolute right-0 top-0 grid size-11 place-items-center rounded-xl text-foreground hover:bg-secondary md:hidden">
              <ArrowRight size={18} aria-hidden />
            </button>
          </div>
        </form>

        <div className="flex shrink-0 items-center md:ml-auto md:gap-1.5">
          <NotificationBell {...(profile ? { userId: profile.id } : {})} />
          <UserMenu profile={profile ?? null} />
        </div>
      </div>
    </header>
  );
}
