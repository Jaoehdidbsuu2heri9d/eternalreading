import { createFileRoute, Link, useLocation } from "@tanstack/react-router";
import { useSession } from "@/hooks/useAuth";
import {
  useLife,
  useChange,
  type Studio,
  type Stamp,
  type BondsData,
  type Family,
  type Action,
} from "@/components/life/api";
import { Passport } from "@/components/life/Visuals";
import { Workshop } from "@/components/life/Studio";
import { Dynasty } from "@/components/life/Dynasty";
import { Bonds } from "@/components/life/Bonds";
import "@/components/pulse/pulse.css";

export const Route = createFileRoute("/_authenticated/vida")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Eternal Life — Sua história" }] }),
  component: LifePage,
});
function LifePage() {
  const { user } = useSession();
  return user ? <Life uid={user.id} key={user.id} /> : null;
}
const tabs = {
  lacos: "Laços",
  dinastias: "Dinastias",
  studio: "Studio",
  passaporte: "Passaporte",
  mercado: "Mercado",
};
export function Life({ uid }: { uid: string }) {
  const hash = useLocation({ select: (l) => l.hash });
  const tab = Object.hasOwn(tabs, hash) ? hash : "lacos";
  const bonds = useLife<BondsData>(uid, "bonds", tab === "lacos" || tab === "dinastias");
  const family = useLife<Family>(uid, "family", tab === "dinastias");
  const studio = useLife<Studio>(uid, "studio", tab === "studio" || tab === "mercado");
  const book = useLife<{ book: Stamp[]; shared: boolean }>(uid, "passport", tab === "passaporte");
  const change = useChange();
  const act: Action = (op, args = {}) => change.mutate({ op, args });
  const queries =
    tab === "lacos"
      ? [bonds]
      : tab === "dinastias"
        ? [family, bonds]
        : tab === "passaporte"
          ? [book]
          : [studio];
  const error = queries.find((q) => q.error)?.error;
  return (
    <div className="life pulse mx-auto max-w-5xl space-y-4 px-3 py-5 pb-28 sm:px-6">
      <div className="life-hero">
        <p className="text-xs uppercase tracking-[.22em]">Clube Eterno · Leitores</p>
        <h1>Eternal Life</h1>
        <p>Suas histórias, seus laços.</p>
      </div>
      <nav className="rail">
        {Object.entries(tabs).map(([k, v]) => (
          <Link key={k} to="/vida" hash={k} className="chip" aria-pressed={tab === k}>
            {v}
          </Link>
        ))}
      </nav>
      {error ? (
        <p role="alert">
          {error.message}{" "}
          <button className="chip" onClick={() => queries.forEach((q) => void q.refetch())}>
            Atualizar
          </button>
        </p>
      ) : queries.some((q) => q.isPending) ? (
        <p role="status">Carregando…</p>
      ) : null}
      {change.status !== "idle" && (
        <button
          className="fixed bottom-24 left-1/2 z-50 max-w-[90%] -translate-x-1/2 rounded-xl border bg-card p-3 text-sm shadow-xl"
          role="status"
          onClick={() => {
            if (!change.isPending) change.reset();
          }}
        >
          {change.error?.message ?? (change.isPending ? "Salvando…" : "Salvo ✓ · fechar")}
        </button>
      )}
      <fieldset disabled={change.isPending} className="min-w-0 space-y-4" key={tab}>
        {tab === "lacos" && bonds.data && <Bonds uid={uid} data={bonds.data} act={act} />}
        {tab === "dinastias" && family.data && bonds.data && (
          <Dynasty uid={uid} data={family.data} friends={bonds.data.friends} act={act} />
        )}
        {(tab === "studio" || tab === "mercado") && studio.data && (
          <Workshop act={act} d={studio.data} market={tab === "mercado"} />
        )}
        {tab === "passaporte" && book.data && (
          <div className="panel space-y-3">
            <h2 className="text-xl font-bold">Passaporte de histórias</h2>
            <Passport book={book.data.book} />
            <label>
              <input
                type="checkbox"
                checked={book.data.shared}
                onChange={(e) => act("share", { share: e.target.checked })}
              />
              Mostrar carimbos e minhas notas no perfil público
            </label>
            <Link to="/favoritos" className="chip">
              Avaliar obras na biblioteca
            </Link>
          </div>
        )}
      </fieldset>
    </div>
  );
}
