import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState, type FormEvent } from "react";
import { BookMarked, BookOpen, CheckCircle2, FolderPlus, Heart, LibraryBig, Plus, Search, Star, Trash2 } from "lucide-react";

import { MangaGrid, MangaGridSkeleton } from "@/components/MangaGrid";
import { RadarWatchButton } from "@/components/RadarWatchButton";
import { LibraryWorkEditor } from "@/components/LibraryWorkEditor";
import { Button } from "@/components/common/EButton";
import { fetchFavorites, fetchLibraryWorks } from "@/lib/api";
import { useSession } from "@/hooks/useAuth";
import { LIBRARY_STATUS, LIBRARY_STATUSES, collectionNameSchema, isLibraryMigrationMissing, libraryProgress, libraryStatus, matchesLibraryTab, type LibrarySnapshot, type LibraryTab, type LibraryWork } from "@/lib/library";
import { createLibraryCollection, libraryError, libraryKey, removeLibraryCollection, renameLibraryCollection, useLibrary } from "@/lib/library-api";
import type { LibraryTitle } from "@/lib/api";
import { HomeImage } from "@/components/home/HomeImage";

export const Route = createFileRoute("/_authenticated/favoritos")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Minha biblioteca — Eternal" },
    { name: "description", content: "Organize suas leituras, favoritos e coleções pessoais." },
    { property: "og:title", content: "Eternal Library — Minha biblioteca" },
  ] }),
  component: LibraryPage,
});
const field = "min-h-11 w-full min-w-0 rounded-xl border border-border bg-input px-3 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function LibraryPage() {
  const { user, loading } = useSession();
  const library = useLibrary(user?.id);
  const ids = useMemo(() => [...new Set(library.data?.works.map((item) => item.manga_id) ?? [])].sort(), [library.data]);
  const works = useQuery({
    queryKey: ["library-works", user?.id, ids], enabled: !!user && !!library.data,
    queryFn: () => fetchLibraryWorks(ids), staleTime: 60_000,
  });
  const fallback = useQuery({
    queryKey: ["favorites", user?.id],
    enabled: !!user && library.isError && !library.data,
    queryFn: () => fetchFavorites(user!.id),
  });

  return <div className="mx-auto w-full min-w-0 max-w-7xl px-3 pb-12 pt-5 sm:px-6 sm:pt-8">
    <header className="relative mb-6 overflow-hidden rounded-[1.5rem] border border-primary/20 bg-gradient-to-br from-card via-card to-primary/10 p-5 sm:p-8">
      <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-primary"><LibraryBig className="h-4 w-4" aria-hidden /> Eternal Library</div>
      <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Minha biblioteca</h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">Seu próprio universo de histórias. Organize o que está lendo, descubra o que falta e monte suas coleções.</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link to="/explorar" className="gradient-eternal inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold text-primary-foreground"><Plus className="h-4 w-4" aria-hidden /> Explorar obras</Link>
        <Link to="/historico" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-background/50 px-4 text-sm font-medium"><BookOpen className="h-4 w-4" aria-hidden /> Histórico</Link>
      </div>
    </header>
    {loading || !user || library.isPending ? <MangaGridSkeleton count={6} />
      : library.data ? <LibraryShelf key={user.id} snapshot={library.data} mangas={works.data ?? []} userId={user.id}
          loading={works.isPending} failed={works.isError} reload={() => { void library.refetch(); void works.refetch(); }} />
      : <section className="space-y-4">
          <div role="status" className="rounded-2xl border border-border bg-card p-4 text-sm text-muted-foreground">
            <p>{isLibraryMigrationMissing(library.error) ? "As coleções e listas serão ativadas após a atualização do banco. Seus favoritos continuam disponíveis." : "Não foi possível carregar a biblioteca completa. Seus favoritos estão abaixo, quando disponíveis."}</p>
            <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => void library.refetch()}>Tentar novamente</Button>
          </div>
          <h2 className="text-lg font-bold">Favoritos</h2>
          {fallback.isPending ? <MangaGridSkeleton count={6} /> : fallback.isError ? <p role="alert" className="text-sm text-destructive">Não foi possível carregar seus favoritos.</p> : <MangaGrid items={fallback.data ?? []} empty="Você ainda não favoritou nenhuma obra." />}
        </section>}
  </div>;
}

function LibraryShelf({ snapshot, mangas, userId, loading, failed, reload }: {
  snapshot: LibrarySnapshot; mangas: LibraryTitle[]; userId: string; loading: boolean; failed: boolean; reload: () => void;
}) {
  const qc = useQueryClient();
  const [tab, setTab] = useState<LibraryTab>("all");
  const [selected, setSelected] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"recent" | "title" | "progress" | "rating">("recent");
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const byId = new Map(snapshot.works.map((item) => [item.manga_id, item]));
  const records = mangas.flatMap((manga) => { const row = byId.get(manga.id); return row ? [{ manga, row }] : []; });
  const collectionIds = new Set(snapshot.items.filter((item) => item.collection_id === selected).map((item) => item.manga_id));
  const visible = records.filter(({ manga, row }) =>
    matchesLibraryTab(tab, row, manga) && (!selected || collectionIds.has(manga.id)) &&
    (!search.trim() || (manga.title + " " + (manga.alt_title ?? "")).toLocaleLowerCase("pt-BR").includes(search.trim().toLocaleLowerCase("pt-BR"))))
    .sort((a, b) => sort === "title" ? a.manga.title.localeCompare(b.manga.title, "pt-BR")
      : sort === "rating" ? (b.row.rating ?? 0) - (a.row.rating ?? 0)
      : sort === "progress" ? libraryProgress(b.row).percent - libraryProgress(a.row).percent
      : (b.row.last_read_at ?? b.manga.updated_at).localeCompare(a.row.last_read_at ?? a.manga.updated_at));
  const totalReads = records.reduce((sum, item) => sum + libraryProgress(item.row).completed, 0);
  const tabs: { value: LibraryTab; label: string }[] = [
    { value: "all", label: "Todas" }, { value: "favorites", label: "Favoritos" },
    ...LIBRARY_STATUSES.map((value) => ({ value, label: LIBRARY_STATUS[value] })),
  ];
  const refresh = () => qc.invalidateQueries({ queryKey: libraryKey(userId) });
  const changeCollection = useMutation({
    mutationFn: async ({ id, title }: { id: string | null; title: string }) => id ? renameLibraryCollection(userId, id, title) : createLibraryCollection(userId, title),
    onSuccess: async () => { setName(""); setEditing(null); setMessage("Coleção salva."); await refresh(); },
    onError: (error) => setMessage(libraryError(error)),
  });
  const removeCollection = useMutation({
    mutationFn: (id: string) => removeLibraryCollection(userId, id),
    onSuccess: async (_, id) => { if (selected === id) setSelected(""); if (editing === id) { setEditing(null); setName(""); } setDeleting(null); setMessage("Coleção removida. Suas leituras e favoritos foram preservados."); await refresh(); },
    onError: (error) => setMessage(libraryError(error)),
  });
  const busy = changeCollection.isPending || removeCollection.isPending;
  function saveCollection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = collectionNameSchema.safeParse(name);
    if (!parsed.success) { setMessage(parsed.error.issues[0]?.message ?? "Nome inválido."); return; }
    setMessage(""); changeCollection.mutate({ id: editing, title: parsed.data });
  }

  return <div className="space-y-6">
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
      {[
        { label: "Obras na biblioteca", value: snapshot.works.length, Icon: LibraryBig },
        { label: "Favoritos", value: snapshot.works.filter((row) => row.favorite).length, Icon: Heart },
        { label: "Capítulos validados", value: loading || failed ? null : totalReads, Icon: CheckCircle2 },
        { label: "Coleções", value: snapshot.collections.length, Icon: BookMarked },
      ].map(({ label, value, Icon }) => <div key={label} className="min-w-0 rounded-2xl border border-border bg-card p-3 sm:p-4">
        <Icon className="mb-2 h-5 w-5 text-primary" aria-hidden /><strong className="block text-2xl font-black tabular-nums">{value ?? "—"}</strong><span className="text-xs text-muted-foreground">{label}</span>
      </div>)}
    </div>
    <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
      <h2 className="flex items-center gap-2 font-bold"><FolderPlus className="h-5 w-5 text-primary" /> Minhas coleções</h2>
      <p className="mt-1 text-xs text-muted-foreground">Crie estantes temáticas e adicione obras pelo botão Organizar.</p>
      <form className="mt-4 flex flex-wrap items-center gap-2" onSubmit={saveCollection}>
        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={60} placeholder={editing ? "Novo nome da coleção" : "Ex.: Regressão e fantasia"} aria-label="Nome da coleção" className={field + " flex-1 basis-40"} disabled={busy} />
        <Button type="submit" disabled={busy}>{changeCollection.isPending ? "Salvando..." : editing ? "Renomear" : "Criar coleção"}</Button>
        {editing && <Button type="button" variant="ghost" disabled={busy} onClick={() => { setEditing(null); setName(""); }}>Cancelar</Button>}
      </form>
      {snapshot.collections.length > 0 && <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {snapshot.collections.map((collection) => <div key={collection.id} className="min-w-0 rounded-xl border border-border p-3">
          <button type="button" onClick={() => setSelected(selected === collection.id ? "" : collection.id)}
            aria-pressed={selected === collection.id} className={`w-full min-w-0 rounded-lg p-2 text-left ${selected === collection.id ? "bg-primary/15 text-primary" : "hover:bg-secondary"}`}>
            <span className="block break-words text-sm font-bold">{collection.name}</span><span className="text-xs text-muted-foreground">{snapshot.items.filter((item) => item.collection_id === collection.id).length} obras</span>
          </button>
          {deleting === collection.id ? <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <p className="w-full text-muted-foreground">Excluir apenas esta coleção?</p>
            <Button type="button" size="sm" variant="danger" disabled={busy} onClick={() => removeCollection.mutate(collection.id)}>Excluir</Button>
            <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => setDeleting(null)}>Cancelar</Button>
          </div> : <div className="mt-1 flex flex-wrap gap-1">
            <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => { setEditing(collection.id); setName(collection.name); setDeleting(null); }}>Renomear</Button>
            <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => setDeleting(collection.id)} aria-label={`Excluir coleção ${collection.name}`}><Trash2 className="h-4 w-4" aria-hidden /></Button>
          </div>}
        </div>)}
      </div>}
      {message && <p role="status" className="mt-3 text-sm text-muted-foreground">{message}</p>}
    </section>
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold">{selected ? snapshot.collections.find((item) => item.id === selected)?.name ?? "Coleção" : "Suas obras"}</h2>
        {selected && <Button type="button" size="sm" variant="ghost" onClick={() => setSelected("")}>Ver todas as coleções</Button>}
      </div>
      <div role="group" aria-label="Filtrar estado de leitura" className="flex flex-wrap gap-2">
        {tabs.map((item) => <button type="button" key={item.value} aria-pressed={tab === item.value}
          onClick={() => setTab(item.value)} className={`min-h-10 rounded-full border px-3 py-2 text-xs font-semibold transition ${tab === item.value ? "border-primary bg-primary/15 text-primary" : "border-border bg-card text-muted-foreground hover:text-foreground"}`}>{item.label}</button>)}
      </div>
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <label className="relative"><Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" aria-hidden /><input className={field + " pl-9"} aria-label="Pesquisar na biblioteca" placeholder="Pesquisar na sua biblioteca..." value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <select aria-label="Ordenar biblioteca" className={field} value={sort} onChange={(event) => setSort(event.target.value as typeof sort)}><option value="recent">Recentes</option><option value="title">Nome A–Z</option><option value="progress">Maior progresso</option><option value="rating">Minha avaliação</option></select>
      </div>
      {loading ? <MangaGridSkeleton count={6} /> : failed ? <div role="alert" className="rounded-xl border border-border p-4 text-sm">Não foi possível carregar as obras. <Button size="sm" variant="outline" onClick={reload}>Tentar novamente</Button></div>
        : visible.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{visible.map(({ manga, row }) => <LibraryCard key={manga.id} manga={manga} row={row} userId={userId} />)}</div>
        : <div className="rounded-2xl border border-dashed border-border bg-card/40 p-8 text-center"><BookOpen className="mx-auto h-9 w-9 text-muted-foreground" /><h3 className="mt-3 font-bold">Nenhuma obra nesta lista</h3><p className="mt-2 text-sm text-muted-foreground">Adicione obras pela página de detalhes ou ajuste seus filtros.</p><Link to="/explorar" className="mt-4 inline-flex text-sm font-semibold text-primary hover:underline">Descobrir histórias</Link></div>}
    </section>
  </div>;
}

function LibraryCard({ manga, row, userId }: { manga: LibraryTitle; row: LibraryWork; userId: string }) {
  const progress = libraryProgress(row);
  return <article className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm">
    <Link to="/obra/$slug" params={{ slug: manga.slug }} className="flex min-w-0 gap-3 rounded-xl focus-visible:ring-2 focus-visible:ring-ring">
      <div className="relative aspect-[2/3] w-[72px] shrink-0 overflow-hidden rounded-lg bg-surface-2 sm:w-20">
        {manga.cover_url ? <HomeImage src={manga.cover_url} alt="" loading="lazy" decoding="async" width={120} height={180} className="h-full w-full object-cover" /> : <BookOpen className="absolute inset-0 m-auto h-6 w-6 text-muted-foreground" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-sm font-bold">{manga.title}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="rounded-full bg-primary/10 px-2 py-1 font-medium text-primary">{LIBRARY_STATUS[libraryStatus(row, manga)]}</span>
          {row.favorite && <Heart className="h-3.5 w-3.5 fill-primary text-primary" aria-label="Favorito" />}
          {row.rating !== null && <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />{row.rating}/5</span>}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{progress.completed} de {progress.total} capítulos lidos</p>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label="Capítulos validados" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent}><div className="gradient-eternal h-full" style={{ width: progress.percent + "%" }} /></div>
        <p className="mt-1 text-[11px] text-muted-foreground">{!progress.total ? "Sem capítulos disponíveis" : progress.caughtUp ? "Em dia com a obra" : `Faltam ${progress.remaining} capítulos`}</p>
      </div>
    </Link>
    {row.favorite && <RadarWatchButton userId={userId} mangaId={manga.id} title={manga.title} favorite favoriteLoading={false} />}
    <div className="mt-auto grid grid-cols-2 gap-2">
      <Link {...(row.last_chapter_number !== null && (row.last_progress ?? 0) < 100 ? { to: "/ler/$obra/$capitulo" as const, params: { obra: manga.slug, capitulo: String(row.last_chapter_number) } } : { to: "/obra/$slug" as const, params: { slug: manga.slug } })}
        className="gradient-eternal inline-flex min-h-10 min-w-0 items-center justify-center rounded-xl px-2 text-xs font-bold text-primary-foreground">{row.last_read_at ? "Continuar" : "Ver obra"}</Link>
      <LibraryWorkEditor manga={manga} userId={userId} compact />
    </div>
  </article>;
}
