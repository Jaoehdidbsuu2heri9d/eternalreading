import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePerformance } from "@/components/PerformanceProvider";
import { yearStory } from "./api";

type Book = { name: string; n: number };
export type Story = {
  year: number;
  years: number[];
  through: string;
  reads: number;
  works: number;
  days: number;
  first: string | null;
  streak: number;
  peak: { date: string; n: number } | null;
  months: Record<string, number> | null;
  top: Book[];
  community: Book[];
  genres: string[];
  total: number;
};
const number = (n: number) => n.toLocaleString("pt-BR");
const date = (s: string) => s.split("-").reverse().join("/");
const monthNames = "Jan Fev Mar Abr Mai Jun Jul Ago Set Out Nov Dez".split(" ");
function podium(books: Book[]) {
  return books.length ? (
    <ol>
      {books.map((book, i) => (
        <li key={i}>
          <span>
            {i + 1}. {book.name}
          </span>
          <b>{number(book.n)}</b>
        </li>
      ))}
    </ol>
  ) : (
    <p>Nenhuma obra pública para exibir neste período.</p>
  );
}
export function YearStory({ uid }: { uid: string }) {
  const [year, setYear] = useState<number | null>(null);
  const q = useQuery({
    queryKey: ["eternal-year", uid, year],
    queryFn: () => yearStory(year),
    staleTime: 300000,
    retry: 1,
  });
  const data = q.data;
  if (!data)
    return q.isError ? (
      <button onClick={() => void q.refetch()}>Tentar carregar a retrospectiva de novo</button>
    ) : (
      <p>Reunindo suas leituras…</p>
    );
  return (
    <section className="year-cover">
      <small>Eternal Reading · Nossa História</small>
      <h2>Sua vida em capítulos</h2>
      <label>
        Período{" "}
        <select value={data.year} onChange={(e) => setYear(Number(e.target.value))}>
          {data.years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
          <option value={0}>Todos os anos</option>
        </select>
      </label>
      <p>
        {data.reads
          ? number(data.reads) +
            " capítulos · " +
            number(data.works) +
            " obras · " +
            number(data.days) +
            " dias de leitura"
          : "Você ainda não tem leituras registradas neste período."}
      </p>
      <Reel key={data.year} data={data} />
      <p>
        Até {date(data.through)} · Cada capítulo conta uma vez, na primeira leitura registrada. Os
        rankings mostram apenas obras públicas livres para menores.
      </p>
    </section>
  );
}

function Reel({ data: d }: { data: Story }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [paused, pause] = useState(false);
  const [page, setPage] = useState(0);
  const [copied, copy] = useState(false);
  const start = useRef<number | null>(null);
  const { reducedMotion, hidden } = usePerformance();
  const period = d.year ? String(d.year) : "Todos os anos";
  const bars = d.year
    ? monthNames.map((label, i) => ({ label, n: d.months?.[String(i + 1).padStart(2, "0")] ?? 0 }))
    : Object.entries(d.months ?? {}).map(([label, n]) => ({ label, n }));
  const max = Math.max(1, ...bars.map((b) => b.n));
  const summary =
    "Minha história na Eternal · " +
    period +
    " — " +
    number(d.reads) +
    " capítulos, " +
    number(d.works) +
    " obras e " +
    number(d.days) +
    " dias de leitura.";
  const slides = [
    ...(d.reads
      ? [
          {
            title: "Tudo começou em " + date(d.first!),
            body: (
              <>
                <em>{number(d.reads)}</em>
                <p>capítulos em {number(d.works)} obras. Cada leitura deixou sua marca.</p>
              </>
            ),
          },
          {
            title: "Seu ritmo de leitura",
            body: (
              <>
                <em>{number(d.days)} dias</em>
                <p>
                  Sua maior sequência foi de {d.streak} {d.streak === 1 ? "dia" : "dias"}. Em{" "}
                  {date(d.peak!.date)}, você leu {number(d.peak!.n)} capítulos.
                </p>
                <div className="year-bars">
                  {bars.map((b) => (
                    <div key={b.label} title={b.label + " · " + number(b.n)}>
                      <i style={{ height: (b.n / max) * 100 + "%" }} />
                      <span>{b.label}</span>
                    </div>
                  ))}
                </div>
                <p>
                  Mais leituras em{" "}
                  {bars
                    .filter((b) => b.n === max)
                    .map((b) => b.label)
                    .join(", ")}{" "}
                  · {number(max)}
                </p>
              </>
            ),
          },
          {
            title: "As obras que mais te prenderam",
            body: (
              <>
                {podium(d.top)}
                <p>Por capítulos lidos</p>
              </>
            ),
          },
          ...(d.genres.length
            ? [
                {
                  title: "Os gêneros da sua história",
                  body: (
                    <>
                      {d.genres.map((g) => (
                        <em key={g}>{g}</em>
                      ))}
                    </>
                  ),
                },
              ]
            : []),
        ]
      : []),
    {
      title: "A Eternal em números",
      body: (
        <>
          <em>{number(d.total)}</em>
          <p>capítulos lidos pela comunidade</p>
          {podium(d.community)}
        </>
      ),
    },
    {
      title: "Nossa história continua",
      body: (
        <>
          {d.reads > 0 && (
            <>
              <p>{summary}</p>
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(summary);
                    copy(true);
                  } catch {
                    window.prompt("Copie seu resumo", summary);
                  }
                }}
              >
                {copied ? "Resumo copiado" : "Copiar meu resumo"}
              </button>
            </>
          )}
          <button
            onClick={() => {
              setPage(0);
              pause(reducedMotion);
            }}
          >
            Rever
          </button>
        </>
      ),
    },
  ];
  const last = slides.length - 1;
  const go = (delta: number) => setPage((p) => Math.min(last, Math.max(0, p + delta)));
  useEffect(() => {
    if (!open || paused || hidden || page >= last) return;
    const timer = window.setTimeout(() => setPage(page + 1), 7000);
    return () => window.clearTimeout(timer);
  }, [open, page, paused, hidden, last]);
  const slide = slides[page] ?? slides[last]!;
  const art = ["rosal", "glacio", "fenix"][page % 3];
  return (
    <>
      <button
        onClick={() => {
          setPage(0);
          pause(reducedMotion);
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        {d.reads ? "Assistir à retrospectiva" : "Ver retrospectiva da comunidade"}
      </button>
      <dialog
        ref={dialog}
        className="year-reel"
        aria-label="Retrospectiva Eternal"
        onClose={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
      >
        {open && (
          <div
            className="year-panel"
            style={{
              backgroundImage:
                "linear-gradient(#09071938,#090719b8 36%,#090719f5 91%),url(/collections/supreme/" +
                art +
                "-banner.webp)",
            }}
            onTouchStart={(e) => {
              start.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              const end = e.changedTouches[0]?.clientX;
              if (end != null && start.current != null && Math.abs(start.current - end) > 60)
                go(end < start.current ? 1 : -1);
              start.current = null;
            }}
          >
            <div className="year-steps">
              {slides.map((_, i) => (
                <i key={i} data-lit={i <= page} />
              ))}
            </div>
            <div className="year-buttons">
              <small>Eternal · {period}</small>
              <button onClick={() => dialog.current?.close()}>Fechar</button>
            </div>
            <div key={page} className="year-slide" aria-live="polite">
              <h2>{slide.title}</h2>
              {slide.body}
            </div>
            <div className="year-buttons">
              <button disabled={!page} onClick={() => go(-1)}>
                Voltar
              </button>
              {page < last && (
                <button onClick={() => pause(!paused)}>{paused ? "Continuar" : "Pausar"}</button>
              )}
              <button onClick={() => (page === last ? dialog.current?.close() : go(1))}>
                {page === last ? "Concluir" : "Avançar"}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
