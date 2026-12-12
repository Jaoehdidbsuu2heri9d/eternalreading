import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BookMarked, FolderPlus, Loader2, Star } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { LIBRARY_STATUS, LIBRARY_STATUSES, isLibraryMigrationMissing, type LibrarySnapshot, type LibraryStatus } from "@/lib/library";
import { libraryError, libraryKey, saveLibraryEntry, setLibraryCollectionItem, useLibrary } from "@/lib/library-api";

type Work = { id: string; title: string };
const selectClass = "w-full min-h-11 rounded-xl border border-border bg-input px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function LibraryWorkEditor({ manga, userId, compact = false }: { manga: Work; userId: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const library = useLibrary(userId, open);
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild><Button type="button" variant="outline" size={compact ? "sm" : "md"}
      className={compact ? "min-h-10 w-full border-border" : "min-h-11 border-primary/30 bg-primary/5"}>
      <BookMarked className="h-4 w-4 shrink-0" aria-hidden />{compact ? "Organizar" : "Minha biblioteca"}
    </Button></DialogTrigger>
    <DialogContent className="max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_1.5rem)] max-w-md overflow-y-auto overscroll-contain rounded-2xl p-4 sm:p-6">
      <DialogHeader className="pr-7 text-left">
        <DialogTitle>Organizar leitura</DialogTitle>
        <DialogDescription className="break-words">{manga.title} · Suas listas e notas são privadas.</DialogDescription>
      </DialogHeader>
      {library.data ? <EditorFields key={userId + ":" + manga.id} snapshot={library.data} mangaId={manga.id} userId={userId} onSaved={() => setOpen(false)} />
        : library.isError ? <div role="alert" className="space-y-3 rounded-xl border border-border p-4 text-sm text-muted-foreground">
          <p>{isLibraryMigrationMissing(library.error) ? "A organização avançada ainda precisa da atualização do banco. Seus favoritos continuam funcionando." : "Não foi possível carregar sua biblioteca."}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => void library.refetch()}>Tentar novamente</Button>
        </div> : <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Carregando biblioteca...</p>}
      <DialogClose asChild><Button type="button" variant="ghost" className="w-full">Fechar</Button></DialogClose>
    </DialogContent>
  </Dialog>;
}

function EditorFields({ snapshot, mangaId, userId, onSaved }: {
  snapshot: LibrarySnapshot; mangaId: string; userId: string; onSaved: () => void;
}) {
  const qc = useQueryClient();
  const work = snapshot.works.find((item) => item.manga_id === mangaId);
  const [status, setStatus] = useState<LibraryStatus | "auto">(work?.reading_status ?? "auto");
  const [rating, setRating] = useState(work?.rating ?? 0);
  const [message, setMessage] = useState("");
  const save = useMutation({
    mutationFn: () => saveLibraryEntry(userId, mangaId, status === "auto" ? null : status, rating || null),
    onSuccess: async () => { await Promise.all([qc.invalidateQueries({ queryKey: libraryKey(userId) }), qc.invalidateQueries({ queryKey: ["radar", userId] })]); onSaved(); },
    onError: (error) => setMessage(libraryError(error)),
  });
  const membership = useMutation({
    mutationFn: ({ id, included }: { id: string; included: boolean }) => setLibraryCollectionItem(userId, mangaId, id, included),
    onSuccess: async () => { setMessage("Coleção atualizada."); await qc.invalidateQueries({ queryKey: libraryKey(userId) }); },
    onError: (error) => setMessage(libraryError(error)),
  });
  const busy = save.isPending || membership.isPending;
  return <div className="space-y-4">
    <label className="block space-y-2 text-sm font-medium"><span>Estado de leitura</span>
      <select className={selectClass} value={status} disabled={busy} onChange={(event) => setStatus(event.target.value as LibraryStatus | "auto")}>
        <option value="auto">Automático (pelo histórico)</option>
        {LIBRARY_STATUSES.map((value) => <option key={value} value={value}>{LIBRARY_STATUS[value]}</option>)}
      </select>
    </label>
    <div><p className="mb-2 text-sm font-medium">Minha avaliação</p>
      <div className="flex flex-wrap items-center gap-1" aria-label="Nota pessoal">
        {[1, 2, 3, 4, 5].map((value) => <button type="button" key={value} disabled={busy}
          aria-label={`Avaliar com ${value} de 5 estrelas`} aria-pressed={rating === value}
          className="grid h-11 w-11 place-items-center rounded-xl border border-border hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => setRating(value)}><Star className={`h-5 w-5 ${rating >= value ? "fill-amber-300 text-amber-300" : "text-muted-foreground"}`} /></button>)}
      </div>
      <button type="button" disabled={busy} onClick={() => setRating(0)} className="mt-2 text-xs text-muted-foreground underline underline-offset-4">Remover nota</button>
    </div>
    <Button type="button" className="w-full" disabled={busy} onClick={() => { setMessage(""); save.mutate(); }}>{save.isPending ? "Salvando..." : "Salvar status e nota"}</Button>
    <section className="space-y-2 border-t border-border pt-4">
      <p className="flex items-center gap-2 text-sm font-semibold"><FolderPlus className="h-4 w-4 text-primary" /> Minhas coleções</p>
      <p className="text-xs text-muted-foreground">Alterações nas coleções são salvas imediatamente.</p>
      {snapshot.collections.map((collection) => {
        const included = snapshot.items.some((item) => item.collection_id === collection.id && item.manga_id === mangaId);
        return <label key={collection.id} className="flex min-h-11 items-center gap-3 rounded-xl border border-border px-3 py-2 text-sm">
          <input type="checkbox" checked={included} disabled={busy} onChange={(event) => { setMessage(""); membership.mutate({ id: collection.id, included: event.target.checked }); }} />
          <span className="min-w-0 break-words">{collection.name}</span>
        </label>;
      })}
      <Link to="/favoritos" className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline">Gerenciar coleções</Link>
    </section>
    {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
    <p className="text-xs text-muted-foreground">Mudar o estado de leitura não altera XP, ranking nem capítulos validados.</p>
  </div>;
}
