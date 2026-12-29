import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Compass, Search, SlidersHorizontal } from "lucide-react";

import { Input, Select } from "@/components/common/EInput";
import { MangaGrid, MangaGridSkeleton } from "@/components/MangaGrid";
import { fetchCatalog, fetchGenres, fetchScans } from "@/lib/api";
import { STATUS_LABEL, TYPE_LABEL } from "@/lib/types";

const searchSchema = z.object({
  q: z.string().optional(),
  genero: z.string().optional(),
  status: z.string().optional(),
  tipo: z.string().optional(),
  scan: z.string().optional(),
  ordem: z.enum(["updated", "popular", "alpha"]).optional(),
});

export const Route = createFileRoute("/_authenticated/explorar")({
  staticData: { sitemap: false },
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Explorar o catálogo — Eternal" },
      { name: "description", content: "Pesquise manhwas, mangás e webtoons por gênero, status, tipo e scan responsável." },
      { property: "og:title", content: "Explorar o catálogo — Eternal" },
      { property: "og:description", content: "Todo o catálogo da comunidade Eternal em um só lugar." },
    ],
  }),
  component: ExplorePage,
});

function ExplorePage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/explorar" });
  const [draft, setDraft] = useState({ source: search.q, value: search.q ?? "" });
  const query = draft.value;
  const setQuery = (value: string) => setDraft({ source: search.q, value });
  // Discard the previous draft before a new URL schedules a search.
  if (draft.source !== search.q) setQuery(search.q ?? "");

  const genres = useQuery({ queryKey: ["genres"], queryFn: fetchGenres });
  const scans = useQuery({ queryKey: ["scans"], queryFn: fetchScans });
  const catalog = useQuery({
    queryKey: ["catalog", search],
    queryFn: () =>
      fetchCatalog({
        ...(search.q ? { search: search.q } : {}),
        ...(search.genero ? { genre: search.genero } : {}),
        ...(search.status ? { status: search.status } : {}),
        ...(search.tipo ? { type: search.tipo } : {}),
        ...(search.scan ? { scan: search.scan } : {}),
        sort: search.ordem ?? "updated",
      }),
  });

  function update(patch: Record<string, string | undefined>) {
    navigate({ search: (prev) => ({ ...prev, ...patch }) });
  }

  useEffect(() => {
    const nextQuery = query.trim();
    if (nextQuery === (search.q ?? "")) return;
    const timeout = window.setTimeout(() => {
      navigate({ search: (prev) => ({ ...prev, q: nextQuery || undefined }) });
    }, 280);
    return () => window.clearTimeout(timeout);
  }, [query, search.q, navigate]);

  const hasFilters = Boolean(search.q || search.genero || search.status || search.tipo || search.scan || search.ordem);

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 sm:py-9">
      <header className="eternal-catalog-hero relative mb-7 overflow-hidden rounded-[1.75rem] border border-white/[0.07] bg-gradient-to-br from-violet-500/[0.13] via-card/85 to-fuchsia-500/[0.055] px-5 py-7 sm:mb-9 sm:px-8 sm:py-9">
        <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full bg-violet-500/15 blur-[80px]" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-400/[0.08] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-violet-200">
              <Compass className="h-3.5 w-3.5" aria-hidden /> Biblioteca Eternal
            </div>
            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Explore novas histórias<span className="text-violet-300">.</span></h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">Encontre seu próximo universo. Filtre por gênero, formato, status ou scan e descubra uma nova leitura.</p>
            <Link to="/atividade" hash="trends" className="inline-flex items-center min-h-11 text-sm text-violet-200 font-bold">Eternal Trends · Ver o que está em alta →</Link>
          </div>
          <div className="hidden h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-violet-300/15 bg-violet-400/[0.08] text-violet-200 sm:flex">
            <Search className="h-7 w-7" aria-hidden />
          </div>
        </div>
      </header>

      <section className="mb-7 rounded-2xl border border-white/[0.07] bg-card/65 p-3 shadow-[0_18px_48px_-38px_rgba(0,0,0,.9)] backdrop-blur-xl sm:mb-8 sm:p-4">
        <div className="mb-3 flex items-center gap-2 px-1">
          <SlidersHorizontal className="h-4 w-4 text-violet-300" aria-hidden />
          <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-foreground/80">Refinar descoberta</h2>
        </div>
        <div className="grid min-w-0 grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-6">
        <div className="col-span-2 min-w-0 lg:col-span-2">
          <label htmlFor="busca" className="sr-only">
            Pesquisar por nome
          </label>
          <Input
            id="busca"
            value={query}
            placeholder="Buscar por título, personagem ou obra..."
            className="h-11 rounded-xl border-white/[0.08] bg-black/15 pl-3"
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Select
          aria-label="Gênero"
          value={search.genero ?? ""}
          onChange={(e) => update({ genero: e.target.value || undefined })}
        >
          <option value="">Todos os gêneros</option>
          {(genres.data ?? []).map((g) => (
            <option key={g.id} value={g.slug}>
              {g.name}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Status"
          value={search.status ?? ""}
          onChange={(e) => update({ status: e.target.value || undefined })}
        >
          <option value="">Qualquer status</option>
          {Object.entries(STATUS_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Tipo"
          value={search.tipo ?? ""}
          onChange={(e) => update({ tipo: e.target.value || undefined })}
        >
          <option value="">Qualquer tipo</option>
          {Object.entries(TYPE_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Ordenação"
          value={search.ordem ?? "updated"}
          onChange={(e) => update({ ordem: e.target.value })}
        >
          <option value="updated">Atualizadas recentemente</option>
          <option value="popular">Mais populares</option>
          <option value="alpha">Ordem alfabética</option>
        </Select>
        <Select
          aria-label="Scan"
          value={search.scan ?? ""}
          onChange={(e) => update({ scan: e.target.value || undefined })}
          className="col-span-2 min-w-0 sm:col-span-1 lg:col-span-1"
        >
          <option value="">Todas as scans</option>
          {(scans.data ?? []).map((s) => (
            <option key={s.id} value={s.slug}>
              {s.name}
            </option>
          ))}
        </Select>
        </div>
      </section>

      {genres.isError || scans.isError ? (
        <p role="status" className="mb-4 rounded-xl border border-amber-300/20 bg-amber-300/5 px-3 py-2 text-xs text-amber-100/80">
          Alguns filtros auxiliares não puderam ser carregados. A busca e o catálogo continuam disponíveis.
        </p>
      ) : null}

      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-violet-300/75">Catálogo</p>
          <h2 className="mt-1 text-lg font-bold sm:text-xl">Histórias para descobrir</h2>
        </div>
        <div className="flex items-center gap-3">
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {catalog.isLoading ? "Buscando obras…" : `${(catalog.data ?? []).length} ${(catalog.data ?? []).length === 1 ? "obra encontrada" : "obras encontradas"}`}
          </p>
          {hasFilters && (
            <button type="button" onClick={() => { setQuery(""); navigate({ search: () => ({}) }); }}
              className="min-h-9 rounded-lg px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/10">
              Limpar filtros
            </button>
          )}
        </div>
      </div>

      {catalog.isLoading ? <MangaGridSkeleton /> : catalog.isError ? (
        <div role="alert" className="rounded-2xl border border-destructive/25 bg-destructive/5 px-6 py-10 text-center">
          <p className="text-sm font-semibold">Não foi possível carregar as obras.</p>
          <p className="mt-1 text-xs text-muted-foreground">Confira sua conexão e tente novamente.</p>
          <button type="button" onClick={() => catalog.refetch()} className="mt-4 min-h-10 rounded-xl border border-border px-4 text-sm font-semibold transition-colors hover:bg-surface-2">
            Tentar novamente
          </button>
        </div>
      ) : <MangaGrid items={catalog.data ?? []} />}
    </div>
  );
}
