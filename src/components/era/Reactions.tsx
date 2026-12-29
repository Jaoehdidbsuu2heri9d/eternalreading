import { createContext, useContext, useState, type ReactNode } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { era } from "@/lib/era";
import { toast } from "sonner";

const icons = { fogo: "🔥", coroa: "👑", choro: "😭", choque: "😱" };
type Emote = keyof typeof icons;
type Counts = Record<
  string,
  { mine: Emote | null; media: boolean | null; counts: Record<Emote, number> }
>;
const Context = createContext<Counts>({});
export function Reactions({
  me,
  ids,
  children,
}: {
  me: string;
  ids: string[];
  children: ReactNode;
}) {
  const query = useQuery({
    queryKey: ["era-reactions", me, ids],
    enabled: !!ids.length,
    staleTime: 30000,
    retry: false,
    queryFn: async () => {
      const data: Counts = {};
      for (let i = 0; i < ids.length; i += 180)
        Object.assign(data, await era<Counts>("reactions", { ids: ids.slice(i, i + 180) }));
      return data;
    },
  });
  return <Context.Provider value={query.data ?? {}}>{children}</Context.Provider>;
}
export function CommentReactions({ id }: { id: string }) {
  const v = useContext(Context)[id],
    qc = useQueryClient();
  const react = useMutation({
    mutationFn: (emote: Emote) => era("react", { id, emote: v?.mine === emote ? null : emote }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["era-reactions"] }),
    onError: () => toast.error("Não foi possível reagir."),
  });
  if (!v) return null;
  return (
    <>
      {v.media && <Reveal id={id} />}
      <div className="flex flex-wrap gap-1 text-xs">
        {(Object.keys(icons) as Emote[]).map((k) => (
          <button
            key={k}
            type="button"
            aria-label={"Reagir com " + k}
            disabled={react.isPending}
            aria-pressed={v.mine === k}
            className="min-h-9 min-w-9 rounded-lg px-1 hover:bg-secondary aria-pressed:bg-primary/30"
            onClick={() => react.mutate(k)}
          >
            {icons[k]} {v.counts[k] || ""}
          </button>
        ))}
      </div>
    </>
  );
}
function Reveal({ id }: { id: string }) {
  const [visible, set] = useState(false);
  return (
    <div>
      <button
        type="button"
        aria-expanded={visible}
        onClick={() => set(!visible)}
        className="min-h-10 text-sm underline"
      >
        {visible ? "Ocultar imagem" : "Ver imagem ou GIF · pode conter spoiler"}
      </button>
      {visible && <Attachment id={id} />}
    </div>
  );
}
function Attachment({ id }: { id: string }) {
  const q = useQuery({
    queryKey: ["era-image", id],
    queryFn: () => era<string>("image", { id }),
    gcTime: 0,
    retry: false,
  });
  return q.data ? (
    <img
      alt="Imagem da resposta"
      className="max-h-60 max-w-full rounded-lg object-contain"
      src={q.data}
    />
  ) : (
    <span role="status">{q.isError ? "Imagem indisponível" : "Carregando…"}</span>
  );
}
type Entry = { id: string; username: string; body: string; approved: boolean | null };
export function ImageReview() {
  const qc = useQueryClient();
  const key = ["era-review"];
  const q = useQuery({ queryKey: key, queryFn: () => era<Entry[]>("review"), retry: false });
  const decision = useMutation({
    mutationFn: (args: { id: string; approve: boolean }) => era<Entry[]>("review", args),
    onSuccess: (items) => {
      qc.setQueryData(key, items);
      void qc.invalidateQueries({ queryKey: ["era-reactions"] });
    },
    onError: () => toast.error("Não foi possível moderar a imagem."),
  });
  return (
    <details className="surface-panel rounded-xl p-4">
      <summary className="cursor-pointer font-semibold">
        Imagens de respostas · {q.data?.filter((i) => !i.approved).length ?? 0} pendentes
      </summary>
      {q.isError && (
        <button type="button" onClick={() => void q.refetch()}>
          Tentar novamente
        </button>
      )}
      {q.data?.map((i) => (
        <article key={i.id} className="border-b py-3 text-sm">
          <b>{i.username}</b> · {i.approved ? "Aprovada" : "Pendente"}
          <p className="line-clamp-3 break-words">{i.body}</p>
          <Reveal id={i.id} />
          {!i.approved && (
            <button
              type="button"
              disabled={decision.isPending}
              className="min-h-10 pr-4 font-bold"
              onClick={() => decision.mutate({ id: i.id, approve: true })}
            >
              Aprovar
            </button>
          )}
          <button
            type="button"
            disabled={decision.isPending}
            onClick={() => decision.mutate({ id: i.id, approve: false })}
            className="min-h-10 text-destructive"
          >
            {i.approved ? "Remover" : "Recusar"}
          </button>
        </article>
      ))}
    </details>
  );
}
