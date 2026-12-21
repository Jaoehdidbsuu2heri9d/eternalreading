import { useState } from "react";
import { Check, LockKeyhole } from "lucide-react";
import {
  nextTitle,
  titleForLevel,
  useTitles,
  RARITY_LABEL,
  RARITY_STYLE,
  type ReaderTitle,
} from "@/lib/titles";
import { ReaderSeal, TitleMark } from "./TitleBadge";

function Milestone({ titles, level }: { titles: ReaderTitle[]; level: number }) {
  const current = titleForLevel(titles, level);
  const next = nextTitle(titles, level);
  if (!current) return null;
  const left = next ? next.level_min - level : 0;
  return (
    <div
      className={`reader-insignia relative mt-3 flex items-center gap-4 rounded-2xl p-4 ${RARITY_STYLE[current.rarity].text}`}
    >
      <div className="grid size-12 shrink-0 rotate-45 place-items-center rounded-xl border border-current sm:size-16">
        <div className="-rotate-45">
          <TitleMark title={current} size={26} />
        </div>
      </div>
      <div className="min-w-0 flex-1 pl-1">
        <p className="mb-1 text-xs font-semibold">
          Título atual · {RARITY_LABEL[current.rarity]} · Nv. {level}
        </p>
        <ReaderSeal title={current} className="px-3 py-1 text-sm" />
        {next ? (
          <>
            <progress
              className="mt-3 block h-1.5 w-full overflow-hidden rounded-full accent-current"
              aria-label={`Progresso até ${next.name}`}
              max={next.level_min - current.level_min}
              value={level - current.level_min}
            />
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              {left === 1 ? "Falta 1 nível" : `Faltam ${left} níveis`} para{" "}
              <strong className="text-foreground">{next.name}</strong> · Nv. {next.level_min}
            </p>
          </>
        ) : (
          <p className="mt-2 text-xs text-foreground">Título máximo alcançado</p>
        )}
      </div>
    </div>
  );
}

export function TitleProgress({ level }: { level: number }) {
  const { data } = useTitles();
  return data?.length ? <Milestone titles={data} level={level} /> : null;
}

const filters = ["Todos", "Conquistados", "Bloqueados"] as const;
export function TitleGallery({ level }: { level: number | undefined }) {
  const { data: titles, isError, refetch } = useTitles();
  const [filter, setFilter] = useState<(typeof filters)[number]>("Todos");
  const current = level === undefined ? null : titleForLevel(titles, level);
  const earned = titles?.filter((t) => level !== undefined && t.level_min <= level).length ?? 0;
  return (
    <section id="titulos" className="mt-10 scroll-mt-24" aria-labelledby="reader-heading">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Progressão</p>
      <h2 id="reader-heading" className="mt-1 text-xl font-bold sm:text-2xl">
        Títulos de leitor
      </h2>
      {!titles?.length ? (
        isError ? (
          <button className="min-h-11 text-sm underline" onClick={() => void refetch()}>
            Tentar carregar títulos novamente
          </button>
        ) : (
          <p className="text-sm text-muted-foreground">
            {titles ? "Nenhum título disponível." : "Carregando títulos…"}
          </p>
        )
      ) : (
        <>
          <p className="mt-1 text-sm text-muted-foreground">
            O título muda automaticamente ao subir de nível e aparece no perfil, no ranking e nos
            comentários.
          </p>
          {level !== undefined && (
            <>
              <Milestone titles={titles} level={level} />
              <div
                className="mt-4 flex flex-wrap items-center gap-1"
                role="group"
                aria-label="Filtrar títulos"
              >
                {filters.map((f) => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={f === filter}
                    onClick={() => setFilter(f)}
                    className="min-h-11 rounded-xl px-2 text-xs font-semibold text-muted-foreground hover:bg-secondary aria-pressed:bg-primary/15 aria-pressed:text-primary sm:px-4"
                  >
                    {f}
                  </button>
                ))}
                <span className="ml-auto text-xs text-muted-foreground">
                  {earned} de {titles.length} conquistados
                </span>
              </div>
            </>
          )}
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {titles.map((t) => {
              const locked = level !== undefined && t.level_min > level;
              if (
                level !== undefined &&
                ((filter === "Bloqueados" && !locked) || (filter === "Conquistados" && locked))
              )
                return null;
              const active = current?.id === t.id;
              const Status = locked ? LockKeyhole : Check;
              return (
                <li
                  key={t.id}
                  aria-current={active ? "step" : undefined}
                  className={`min-w-0 rounded-2xl p-4 ${RARITY_STYLE[t.rarity].text} ${active ? "reader-insignia ring-1 ring-current" : "border border-border bg-card"}`}
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                    <span>
                      Nv. {t.level_min} · {RARITY_LABEL[t.rarity]}
                    </span>
                    {level !== undefined && (
                      <span className="inline-flex items-center gap-1 text-foreground">
                        <Status size={13} aria-hidden />
                        {active ? "Atual" : locked ? "Bloqueado" : "Conquistado"}
                      </span>
                    )}
                  </div>
                  <ReaderSeal title={t} className="py-1 text-sm" />
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {t.description}
                  </p>
                </li>
              );
            })}
          </ul>
          {level !== undefined && filter === "Bloqueados" && earned === titles.length && (
            <p className="text-sm">Todos os títulos foram conquistados.</p>
          )}
        </>
      )}
    </section>
  );
}
