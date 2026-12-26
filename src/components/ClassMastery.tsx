import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { awakening } from "@/lib/awakenings";

const abilities = [
  "Ritmo · +3 XP a cada 3 capítulos",
  "Fortuna · +2 moedas a cada 5 capítulos",
  "Descoberta · +2 XP na primeira leitura de cada obra com esta classe",
];
const branches = [
  ["sage", "Sábio", "+2 XP"],
  ["fortune", "Caçador", "+1 moeda"],
] as const;
export function ClassMastery({ userId, code }: { userId: string; code: string }) {
  const qc = useQueryClient();
  const key = ["class-progress", userId, code];
  const load = async (branch?: string) => {
    const { data, error } = await supabase.rpc(
      "class_progress",
      branch ? { p_branch: branch, p_code: code } : {},
    );
    if (error || data?.[0]?.code !== code) throw new Error("Classe indisponível");
    return data[0];
  };
  const query = useQuery({ queryKey: key, queryFn: () => load(), retry: false });
  const change = useMutation({
    mutationFn: (branch: string) => load(branch),
    onSuccess: (data) => {
      qc.setQueryData(key, data);
      void qc.invalidateQueries({ queryKey: ["class-badges"] });
    },
  });
  const c = query.data;
  if (!c)
    return query.isError ? (
      <button type="button" onClick={() => void query.refetch()}>
        Recarregar missão
      </button>
    ) : (
      <p>Consultando missão…</p>
    );
  const goal = c.pages * (c.mastery ? 3 : 1);
  const works = c.books * (c.mastery ? 2 : 1);
  return (
    <div className="mb-4 grid gap-3 rounded-lg border border-current/30 bg-black/30 p-3 text-sm">
      <div>
        <div className="es-label">Missão · {["Iniciante", "Ascendente", "Mestre"][c.mastery]}</div>
        <h3 className="mt-1 font-bold text-white">
          {c.mastery === 2 ? "Maestria completa" : "Provação"} · {awakening(code)?.name}
        </h3>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {(
          [
            [c.chapters, goal, "Capítulos"],
            [c.works, works, "Obras distintas"],
          ] as const
        ).map(([count, target, label]) => (
          <label key={label} className="text-xs">
            {label} · {count}/{target}
            <progress
              className="mt-1 h-2 w-full"
              style={{ accentColor: "var(--es)" }}
              value={Math.min(count, target)}
              max={target}
            />
          </label>
        ))}
      </div>
      <p className="text-xs leading-relaxed text-slate-300">
        Leia capítulos novos com esta classe equipada.{" "}
        {c.mastery === 0
          ? "Complete as duas metas para liberar uma subclasse e +1 XP por capítulo."
          : c.mastery === 1
            ? "Complete as duas metas para ganhar mais 1 XP por capítulo."
            : "Você atingiu a evolução máxima."}
      </p>
      <div className="border-t border-white/15 pt-2 text-xs leading-relaxed">
        <strong>
          +{1 + c.mastery + (c.branch === "sage" ? 2 : 0)} XP · +
          {c.branch === "fortune" ? "2 moedas" : "1 moeda"} por capítulo
        </strong>
        <p>{abilities[c.skill]}</p>
        <p className="text-slate-300">
          Bônus de hoje · {c.used}/10 capítulos entre todas as classes. Reinicia à meia-noite de
          Brasília.
        </p>
      </div>
      {c.mastery > 0 && (
        <div>
          <p className="es-label mb-2">Escolha sua subclasse</p>
          <div className="grid grid-cols-2 gap-2">
            {branches.map(([id, name, perk]) => (
              <button
                type="button"
                key={id}
                disabled={change.isPending}
                aria-pressed={c.branch === id}
                onClick={() => change.mutate(id)}
                className="min-h-12 rounded border border-white/20 text-xs aria-pressed:bg-cyan-200 aria-pressed:text-slate-950"
              >
                {name} · {perk}
              </button>
            ))}
          </div>
          {change.isError && <p role="alert">Falha ao trocar a subclasse. Tente novamente.</p>}
        </div>
      )}
    </div>
  );
}
