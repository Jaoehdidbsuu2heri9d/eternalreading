import { useState, type CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { usePerformance } from "@/components/PerformanceProvider";
import { date, life, motifs, crests, type Art, type Badge, type Stamp } from "./api";
import "./life.css";
export function useMotion() {
  const { mode, reducedMotion } = usePerformance();
  return mode !== "light" && !reducedMotion ? "life-motion" : "";
}
export function palette(a: Art) {
  return {
    "--a": "hsl(" + a.hue + " 95% 74%)",
    "--b": "hsl(" + a.accent + " 93% 69%)",
    "--speed": a.speed + "s",
  } as CSSProperties;
}
export function Look({ art, name, quiet = false }: { art: Art; name: string; quiet?: boolean }) {
  const mark = motifs[art.motif],
    motion = useMotion();
  return (
    <div style={palette(art)} className={"life-art " + (quiet ? "" : motion)}>
      <div
        className="life-frame grid size-11 place-items-center text-2xl"
        style={{ color: "var(--a)" }}
      >
        {mark}
      </div>
      <div className="min-w-0 flex-1 break-words pr-4">
        <b className="life-name">{name}</b>
        <p className="text-xs">{art.signature}</p>
      </div>
      <span aria-hidden className="orbit">
        <i>{mark}</i>
        <i>{mark}</i>
      </span>
    </div>
  );
}
export function Passport({ book }: { book: Stamp[] }) {
  const [page, set] = useState(0),
    motion = useMotion();
  const entry = book[Math.min(page, book.length - 1)];
  if (!entry)
    return (
      <p>Complete todos os capítulos de uma obra finalizada para ganhar seu primeiro carimbo.</p>
    );
  const n = entry.serial;
  return (
    <div className="mx-auto max-w-sm space-y-3 py-2">
      <div className={"life-book " + motion} key={n}>
        <div className="text-xs uppercase tracking-[.22em]">Eternal · Passaporte</div>
        <div
          className="life-seal"
          style={{ color: "hsl(" + ((entry.slug.length * 39 + n * 7) % 360) + " 48% 31%)" }}
        >
          <span>✧ Nº {String(n).padStart(6, "0")} ✧</span>
          <span className="text-6xl">{crests[n % 6]}</span>
          <span>{date(entry.finished)}</span>
        </div>
        <Link
          to="/obra/$slug"
          params={{ slug: entry.slug }}
          className="block text-lg font-black underline"
        >
          {entry.title}
        </Link>
        <p className="text-sm">
          {entry.chapters} capítulos · {entry.rating ? "★ " + entry.rating + "/5" : "Sem nota"}
        </p>
      </div>
      <div className="flex items-center justify-between text-sm">
        <button
          disabled={!page}
          className="min-h-11 disabled:opacity-40"
          onClick={() => set(page - 1)}
        >
          ← Anterior
        </button>
        {page + 1} / {book.length}
        <button
          disabled={page + 1 >= book.length}
          className="min-h-11 disabled:opacity-40"
          onClick={() => set(page + 1)}
        >
          Próximo →
        </button>
      </div>
    </div>
  );
}
export function useLifeProfile(id: string | undefined) {
  const { data } = useQuery({
    enabled: !!id,
    queryKey: ["life-profile", id],
    queryFn: () => life<Badge & { book: Stamp[] }>("profile", { id }),
    retry: false,
    staleTime: 60000,
  });
  return data && Array.isArray(data.bonds) && Array.isArray(data.book) ? data : undefined;
}
export function LifeProfile({
  data,
  name,
  quiet,
}: {
  data: Badge & { book: Stamp[] };
  name: string;
  quiet: boolean;
}) {
  const { house, art, bonds, book } = data;
  return (
    <>
      {art && <Look art={art} name={name} quiet={quiet} />}
      {house && (
        <div className="mt-2 text-sm font-bold">
          <span style={{ color: "hsl(" + house.color + " 90% 65%)" }}>{crests[house.crest]}</span>{" "}
          Casa {house.surname} {house.heirloom !== null && "· Herdeiro " + crests[house.heirloom]}
        </div>
      )}
      {bonds.map((b) => (
        <Link
          to="/perfil/$username"
          params={{ username: b.name }}
          key={b.serial}
          className="mt-1 block text-sm"
        >
          {b.left ? "◐" : "◑"} {b.wedding ? "Aliança" : "Melhores amigos"} #{b.serial} · @{b.name}
        </Link>
      ))}
      {book.length > 0 && (
        <details className="mt-2">
          <summary className="cursor-pointer font-semibold">
            Passaporte · {book.length} carimbos
          </summary>
          <Passport book={book} />
        </details>
      )}
    </>
  );
}
