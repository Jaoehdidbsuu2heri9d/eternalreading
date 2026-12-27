import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

type Release = { id: string; manga_id: string; number: number; published_at: string };
const date = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });

export function ScheduledChapters({
  works,
}: {
  works?: { id: string; title: string; published: boolean }[];
}) {
  const schedule = useQuery({
    queryKey: ["admin-chapters", "scheduled"],
    refetchInterval: 60000,
    queryFn: async () => {
      const after = new Date().toISOString();
      const groups = new Map<string, Release[]>();
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await supabase
          .from("chapters")
          .select("id,manga_id,number,published_at")
          .eq("status", "published")
          .is("deleted_at", null)
          .gt("published_at", after)
          .order("published_at")
          .order("id")
          .range(offset, offset + 499);
        if (error) throw error;
        for (const item of data) {
          const entries = groups.get(item.manga_id) ?? [];
          entries.push(item);
          groups.set(item.manga_id, entries);
        }
        if (data.length < 500) return Array.from(groups);
      }
    },
  });
  if (schedule.isError)
    return (
      <p role="alert">
        Não foi possível consultar os agendamentos no servidor.{" "}
        <button type="button" className="underline" onClick={() => void schedule.refetch()}>
          Tentar novamente
        </button>
      </p>
    );
  if (!schedule.data?.length) return null;
  const titles = new Map(works?.map((work) => [work.id, work]));
  return (
    <section className="rounded-2xl border border-border p-4 text-sm">
      <h3 className="font-semibold">Agendamentos confirmados no servidor</h3>
      <p className="mb-2 text-xs text-muted-foreground">
        Horários locais. Os capítulos abaixo serão liberados mesmo com o computador desligado.
      </p>
      {schedule.data.map(([id, items]) => {
        const work = titles.get(id);
        return (
          <details key={id} className="border-t border-border py-2">
            <summary className="cursor-pointer break-words">
              {work?.title ?? id} · {items.length} agendado(s) · Próximo capítulo {items[0]!.number}{" "}
              em {date.format(new Date(items[0]!.published_at))}
              {work?.published === false && (
                <span className="block text-amber-400">
                  A obra está oculta. Publique a obra para os leitores terem acesso.
                </span>
              )}
            </summary>
            <ol className="mt-2 max-h-56 overflow-y-auto text-xs">
              {items.map((item) => (
                <li key={item.id} className="py-1">
                  Capítulo {item.number} · {date.format(new Date(item.published_at))}
                </li>
              ))}
            </ol>
          </details>
        );
      })}
    </section>
  );
}
