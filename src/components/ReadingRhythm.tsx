import {HomeImage} from "@/components/home/HomeImage";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Shuffle, Target } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatChapterNumber } from "@/lib/format";
import type { Manga } from "@/lib/types";
import type { Overview } from "@/lib/home-v3";

const dates = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" });
const goals = [1, 3, 5, 10];

export function ReadingGoal({ uid, home = false }: { uid: string; home?: boolean }) {
  const key = "eternal:reading-goal:" + uid;
  const [goal, setGoal] = useState(0);
  const [day, setDay] = useState(() => dates.format(new Date()));
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    function load() {
      try {
        const saved = Number(localStorage.getItem(key));
        setGoal(goals.includes(saved) ? saved : 0);
      } catch {
        setTemporary(true);
      }
    }
    load();
    window.addEventListener("storage", load);
    return () => window.removeEventListener("storage", load);
  }, [key]);
  useEffect(() => {
    if (!goal) return;
    const check = () => setDay(dates.format(new Date()));
    check();
    const timer = window.setInterval(check, 60000);
    window.addEventListener("focus", check);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", check);
    };
  }, [goal]);
  const reads = useQuery({
    queryKey: ["reading-goal", uid, day],
    enabled: goal > 0,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("chapter_reads")
        .select("chapter_id", { count: "exact", head: true })
        .eq("user_id", uid)
        .eq("read_on", day);
      if (error) throw error;
      return count;
    },
  });
  if (!home && !goal) return null;
  const total = reads.data;
  const done = total != null && total >= goal;
  return (
    <div className="min-w-0 space-y-2 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 font-semibold">
          <Target size={17} className="text-primary" />
          Meta diária
        </span>
        {home && (
          <select
            aria-label="Meta diária de leitura"
            className="min-h-11 rounded-lg border border-border bg-background px-2 text-sm"
            value={goal}
            onChange={(e) => {
              const value = Number(e.target.value);
              setGoal(value);
              try {
                localStorage.setItem(key, String(value));
                setTemporary(false);
              } catch {
                setTemporary(true);
              }
            }}
          >
            <option value={0}>Sem meta</option>
            {goals.map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? "capítulo" : "capítulos"}
              </option>
            ))}
          </select>
        )}
      </div>
      {goal > 0 && (
        <div role="status">
          {total != null ? (
            <>
              <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary to-cyan-400 motion-safe:transition-all"
                  style={{ width: Math.min(100, (100 * total) / goal) + "%" }}
                />
              </div>
              <p className="mt-2 text-xs">
                {done ? "Meta alcançada! " : goal - total === 1 ? "Falta um capítulo. " : ""}
                {total} de {goal} hoje · {done ? "Bom descanso!" : "Novas leituras confirmadas"}
              </p>
            </>
          ) : (
            <p className="text-xs">
              {reads.isError ? "Progresso indisponível agora." : "Consultando leituras…"}
            </p>
          )}
        </div>
      )}
      {temporary && <p className="text-xs">Preferência disponível só nesta tela.</p>}
    </div>
  );
}

export function ReadingRhythm({
  uid,
  works,
  overview,
}: {
  uid: string;
  works: Manga[];
  overview: Overview | undefined;
}) {
  const [index, setIndex] = useState(0);
  const picks = works.filter((m) => overview?.works[m.id]?.first != null);
  const pick = picks[index % picks.length];
  const first = pick && overview?.works[pick.id]?.first;
  return (
    <section
      aria-label="Seu ritmo de leitura"
      className="mb-4 flex min-w-0 flex-col gap-3 rounded-2xl border border-primary/25 bg-gradient-to-r from-primary/10 to-card p-3 sm:p-4 lg:flex-row lg:items-center"
    >
      {pick && first != null && (
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
          {pick.cover_url && (
            <HomeImage
              alt=""
              src={pick.cover_url}
              className="h-20 w-14 rounded-lg object-cover"
              loading="lazy"
            />
          )}
          <div className="min-w-0 flex-1 basis-32">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              Experimente uma história
            </p>
            <Link
              className="line-clamp-2 break-words font-bold hover:underline"
              to="/obra/$slug"
              params={{ slug: pick.slug }}
            >
              {pick.title}
            </Link>
            <p className="line-clamp-2 text-xs text-muted-foreground">
              {pick.synopsis || pick.genres?.map((g) => g.name).join(" · ")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              className="gradient-eternal inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-primary-foreground"
              to="/ler/$obra/$capitulo"
              params={{ obra: pick.slug, capitulo: String(first) }}
            >
              <BookOpen size={16} />
              Ler cap. {formatChapterNumber(first)}
            </Link>
            {picks.length > 1 && (
              <button
                type="button"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm hover:bg-secondary"
                onClick={() => setIndex((index + 1) % picks.length)}
              >
                <Shuffle size={16} />
                Outra história
              </button>
            )}
          </div>
        </div>
      )}
      <div
        className={
          pick
            ? "border-t border-border pt-3 lg:w-72 lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0"
            : "w-full"
        }
      >
        <ReadingGoal uid={uid} home />
      </div>
    </section>
  );
}
