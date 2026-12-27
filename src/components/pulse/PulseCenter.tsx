import { useState, useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { Activity, Gift, Heart, Flame, Star } from "lucide-react";
import {
  pulse,
  kinds,
  categories,
  active,
  reward,
  safeLink,
  stamp,
  type Post,
  type Inbox,
} from "@/lib/pulse";
import { NoticeList } from "./NoticeList";
import { Preferences } from "./Preferences";
import { DragonMascot } from "@/components/DragonSequenceWidget";
import { usePerformance } from "@/components/PerformanceProvider";
import "./pulse.css";

const tabs = [
  "Notícias",
  "Correio",
  "Avisos",
  "Calendário",
  "Ao vivo",
  "Status",
  "Preferências",
] as const;
type Tab = (typeof tabs)[number];
type Daily = {
  reads: number;
  week: number;
  updates: number;
  memory: { day: string; number: number; slug: string; title: string } | null;
};
function History({ uid }: { uid: string }) {
  const [archived, toggle] = useState(false),
    [offset, move] = useState(0),
    [category, filter] = useState("");
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ["notifications", uid, "history", archived, category, offset],
    queryFn: () => pulse<Inbox>("inbox", { history: true, archived, category, offset }),
    refetchInterval: 60000,
  });
  const mark = useMutation({
    mutationFn: () => pulse("mark", { all: true }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["notifications", uid] }),
  });
  return (
    <div className="panel space-y-3">
      <div className="rail">
        <label>
          Categoria
          <select
            value={category}
            onChange={(e) => {
              filter(e.target.value);
              move(0);
            }}
          >
            <option value="">Todas</option>
            {Object.entries(categories).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <button
          className="chip"
          aria-pressed={archived}
          onClick={() => {
            toggle(!archived);
            move(0);
          }}
        >
          {archived ? "Voltar ao histórico" : "Arquivados"}
        </button>
        <button className="chip" disabled={mark.isPending} onClick={() => mark.mutate()}>
          Marcar todas como lidas
        </button>
      </div>
      {mark.error && <p role="alert">{mark.error.message}</p>}
      {list.data?.items.length ? (
        <NoticeList items={list.data.items} archived={archived} />
      ) : (
        <p>{list.error?.message ?? (list.isPending ? "Carregando…" : "Nenhum aviso aqui.")}</p>
      )}
      <div className="rail">
        {offset > 0 && (
          <button className="chip" onClick={() => move(offset - 30)}>
            Anterior
          </button>
        )}
        {list.data?.items.length === 30 && (
          <button className="chip" onClick={() => move(offset + 30)}>
            Mais antigos
          </button>
        )}
      </div>
    </div>
  );
}
function countdown(ends: string, now: number) {
  const min = Math.ceil((Date.parse(ends) - now) / 60000);
  return min <= 0
    ? "Encerrado"
    : min > 1440
      ? Math.floor(min / 1440) + "d " + Math.floor((min % 1440) / 60) + "h"
      : Math.floor(min / 60) + "h " + (min % 60) + "min";
}
function useAction(uid: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      op,
      id,
      value,
    }: {
      op: string;
      id?: string;
      value?: string | number | null;
    }) => {
      const result = await pulse<{
        count?: number;
        error?: string;
        prize?: { coins: number; cosmetic: string | null; crate: string | null };
      }>(op, {
        id,
        code: value,
        reaction: value,
        vote: value,
      });
      if (result.error) throw new Error(result.error);
      if (result.count === 0)
        throw new Error(
          op === "redeem"
            ? "Código inválido, já usado ou indisponível para esta conta."
            : "Nenhum prêmio disponível. Confira os requisitos.",
        );
      const prize = result.prize;
      return prize
        ? [prize.coins ? prize.coins + " Eternal Coins" : "", prize.crate, prize.cosmetic]
            .filter(Boolean)
            .join(" · ")
        : result.count;
    },
    onSuccess: (count) => {
      for (const k of [
        "pulse-feed",
        "notifications",
        ...(count
          ? ["wallet", "coin-history", "loot-center", "cosmetics", "shop", "shop-frames"]
          : []),
      ])
        void qc.invalidateQueries({ queryKey: [k] });
    },
  });
}
function Card({ p, uid, now }: { p: Post; uid: string; now: number }) {
  const el = useRef<HTMLElement>(null);
  const save = useAction(uid);
  useEffect(() => {
    const node = el.current;
    if (!node || p.seen || !window.IntersectionObserver) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        void pulse("view", { id: p.id }).catch(() => {});
      }
    });
    io.observe(node);
    return () => io.disconnect();
  }, [p.id, p.seen]);
  return (
    <article ref={el} id={p.id} className="panel scroll-mt-24 space-y-3 self-start">
      <div className="rail justify-between">
        <span className="tag">{kinds[p.kind]}</span>
        <time className="text-xs text-muted-foreground">{stamp(p.starts)}</time>
      </div>
      {p.event_at && (
        <div className="rounded-xl bg-primary/10 p-3 text-sm font-semibold">
          Evento · {stamp(p.event_at)} ·{" "}
          {Date.parse(p.event_at) > now
            ? "Começa em " + countdown(p.event_at, now)
            : "Em andamento"}
        </div>
      )}
      {p.image && (
        <img
          alt=""
          referrerPolicy="no-referrer"
          loading="lazy"
          className="max-h-72 w-full rounded-xl object-contain"
          src={p.image}
        />
      )}
      <h2 className="text-xl font-black">{p.title}</h2>
      <p className="whitespace-pre-wrap text-sm leading-relaxed">{p.body}</p>
      {p.kind === "poll" &&
        p.options?.map((option, i) => (
          <button
            key={i}
            className="chip w-full justify-between"
            aria-pressed={p.vote === i + 1}
            disabled={!!p.vote || save.isPending}
            onClick={() => save.mutate({ op: "vote", id: p.id, value: i + 1 })}
          >
            {option} · {p.totals[i]} votos
          </button>
        ))}
      {reward(p) && (
        <div className="space-y-2 rounded-xl border border-primary/30 bg-primary/10 p-3">
          <div className="rail font-semibold">
            <Gift size={17} />
            {[
              p.coins ? p.coins + " Eternal Coins" : "",
              p.crate ? p.quantity + " × " + p.crate : "",
              p.cosmetic,
            ]
              .filter(Boolean)
              .join(" · ")}
          </div>
          {p.goal > 0 && (
            <>
              <p className="text-sm">
                {p.progress}/{p.goal} capítulos novos no período
              </p>
              <progress
                className="w-full accent-primary"
                value={Math.min(p.progress, p.goal)}
                max={p.goal}
              />
            </>
          )}
          {p.claimed ? (
            <p className="text-sm text-emerald-500">Resgatado em {stamp(p.claimed)}</p>
          ) : p.event_at && Date.parse(p.event_at) > now ? (
            <p>Resgate a partir do início do evento.</p>
          ) : p.progress < p.goal ? (
            <Link className="cta" to="/inicio">
              Escolher leitura
            </Link>
          ) : (
            <button
              className="cta"
              disabled={save.isPending}
              onClick={() => save.mutate({ op: "claim", id: p.id })}
            >
              Resgatar
            </button>
          )}
        </div>
      )}
      {p.link && (
        <a
          className="chip"
          href={safeLink(p.link)}
          onClick={(e) => {
            e.preventDefault();
            void pulse("click", { id: p.id })
              .catch(() => {})
              .finally(() => location.assign(safeLink(p.link)));
          }}
        >
          {p.label || "Abrir"} →
        </a>
      )}
      <div className="rail">
        {(
          [
            ["heart", Heart, "Gostei"],
            ["fire", Flame, "Incrível"],
            ["star", Star, "Favorito"],
          ] as const
        ).map(([v, Icon, label]) => (
          <button
            type="button"
            className="chip"
            aria-label={label}
            key={v}
            disabled={save.isPending}
            aria-pressed={v === p.reaction}
            onClick={() =>
              save.mutate({ op: "react", id: p.id, value: p.reaction === v ? null : v })
            }
          >
            <Icon size={16} />
          </button>
        ))}
        <span className="text-xs">{p.reactions} reações</span>
      </div>
      <p className="text-xs text-muted-foreground">
        Até {stamp(p.ends)} · {countdown(p.ends, now)}
      </p>
      {save.error && <p role="alert">{save.error.message}</p>}
    </article>
  );
}
export function PulseCenter({ uid }: { uid: string }) {
  const [tab, select] = useState<Tab>("Notícias"),
    [filter, setFilter] = useState(""),
    [now, tick] = useState(Date.now);
  const { mode, reducedMotion } = usePerformance();
  const feed = useQuery({
    queryKey: ["pulse-feed", uid],
    queryFn: () => pulse<Post[]>("feed"),
    refetchInterval: tab === "Ao vivo" ? 15000 : 60000,
    retry: false,
  });
  const live = useQuery({
    queryKey: ["pulse-live", uid],
    enabled: tab === "Ao vivo",
    queryFn: () =>
      pulse<Array<{ title: string; slug: string; number: number; published_at: string }>>("live"),
    refetchInterval: 30000,
  });
  const daily = useQuery({
    queryKey: ["pulse-daily", uid],
    queryFn: () => pulse<Daily>("daily"),
    staleTime: 30000,
    retry: false,
  });
  const save = useAction(uid);
  const mem = daily.data?.memory;
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);
  const ready = feed.isSuccess;
  useEffect(() => {
    if (!ready) return;
    function jump() {
      const id = location.hash.slice(1);
      if (!id) return;
      select("Notícias");
      setFilter("");
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    }
    jump();
    window.addEventListener("hashchange", jump);
    return () => window.removeEventListener("hashchange", jump);
  }, [ready]);
  const all = (feed.data ?? []).filter(active);
  const gifts = all.filter(
    (p) =>
      reward(p) &&
      !p.claimed &&
      p.progress >= p.goal &&
      (!p.event_at || Date.parse(p.event_at) <= now),
  );
  const items = all.filter((p) =>
    tab === "Correio"
      ? reward(p)
      : tab === "Calendário"
        ? ["event", "maintenance", "preview", "collection", "secret"].includes(p.kind)
        : tab === "Status"
          ? ["status", "maintenance"].includes(p.kind)
          : tab === "Ao vivo"
            ? p.kind === "live"
            : !filter || filter === p.kind,
  );
  if (tab === "Calendário")
    items.sort((a, b) => Date.parse(a.event_at ?? a.starts) - Date.parse(b.event_at ?? b.starts));
  return (
    <div className="pulse mx-auto max-w-6xl space-y-5 px-3 py-6 pb-28 sm:px-6">
      <header className="panel flare space-y-3">
        <div className="rail">
          <Activity className="text-violet-300" />
          <span className="text-xs uppercase tracking-[.2em]">Central da comunidade</span>
        </div>
        <h1 className="text-4xl font-black tracking-tight">Eternal Pulse</h1>
        {daily.data && (
          <div className="text-sm leading-relaxed">
            <strong>Seu resumo</strong> · {daily.data.reads} capítulos hoje · {daily.data.week} nos
            últimos 7 dias · {daily.data.updates} avisos de capítulos hoje
          </div>
        )}
        {mem && (
          <Link
            className="block text-sm text-violet-200"
            to="/obra/$slug"
            params={{ slug: mem.slug }}
          >
            Memórias · Em {mem.day.split("-").reverse().join("/")} você leu {mem.title}, cap.{" "}
            {mem.number} →
          </Link>
        )}
      </header>
      <nav className="rail" aria-label="Eternal Pulse">
        {tabs.map((t) => (
          <button key={t} className="chip" aria-pressed={tab === t} onClick={() => select(t)}>
            {t}
            {t === "Correio" && gifts.length ? " · " + gifts.length : ""}
          </button>
        ))}
      </nav>
      {tab === "Ao vivo" && (
        <div className="panel space-y-2">
          <h2 className="font-bold">Últimos capítulos no servidor</h2>
          {live.data?.map((c) => (
            <Link
              key={c.slug + c.number}
              className="block text-sm hover:text-primary"
              to="/obra/$slug"
              params={{ slug: c.slug }}
            >
              {c.title} · Cap. {c.number} · {stamp(c.published_at)}
            </Link>
          ))}
          {live.isError && <p role="alert">Radar indisponível.</p>}
        </div>
      )}
      {tab === "Avisos" ? (
        <History uid={uid} />
      ) : tab === "Preferências" ? (
        <Preferences uid={uid} />
      ) : (
        <>
          {tab === "Correio" && (
            <section className="panel space-y-3">
              <div className="rail">
                {mode !== "light" && !reducedMotion && (
                  <div className="w-24">
                    <DragonMascot stage={1} happy={!!gifts.length} />
                  </div>
                )}
                <h2 className="font-bold">Correio do Fagulha</h2>
                <button
                  className="cta"
                  disabled={!gifts.length || save.isPending}
                  onClick={() => save.mutate({ op: "all" })}
                >
                  Resgatar tudo ({gifts.length})
                </button>
              </div>
              <form
                className="flex flex-wrap gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  save.mutate({
                    op: "redeem",
                    value: String(new FormData(e.currentTarget).get("code")),
                  });
                }}
              >
                <label className="min-w-0 flex-1 basis-44">
                  <input
                    name="code"
                    aria-label="Código promocional"
                    placeholder="Código promocional"
                    minLength={6}
                    maxLength={40}
                    required
                  />
                </label>
                <button className="chip" disabled={save.isPending}>
                  Usar código
                </button>
              </form>
              <p role="status">
                {save.error?.message ??
                  (typeof save.data === "string"
                    ? "Você recebeu " + save.data
                    : save.data
                      ? save.data + " resgate(s) confirmado(s)."
                      : "")}
              </p>
            </section>
          )}
          {tab === "Notícias" && (
            <label className="max-w-xs">
              Formato
              <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="">Todas as publicações</option>
                {Object.entries(kinds)
                  .filter(([k]) => k !== "code")
                  .map(([k, v]) => (
                    <option value={k} key={k}>
                      {v}
                    </option>
                  ))}
              </select>
            </label>
          )}
          {tab === "Calendário" && (
            <p>
              Eventos anunciados por data de início ·{" "}
              <Link className="text-primary" to="/atualizacoes">
                Ver calendário de capítulos →
              </Link>
            </p>
          )}
          {feed.isPending ? (
            <p role="status">Carregando publicações…</p>
          ) : feed.isError ? (
            <p role="alert">
              {feed.error.message}{" "}
              <button className="chip" onClick={() => void feed.refetch()}>
                Tentar novamente
              </button>
            </p>
          ) : !items.length ? (
            <p className="panel">
              {tab === "Status"
                ? "Nenhum comunicado de manutenção ou incidente ativo."
                : "Nenhuma publicação ativa nesta seção."}
            </p>
          ) : (
            <div className="grid min-w-0 gap-4 md:grid-cols-2">
              {items.map((p) => (
                <Card key={p.id} uid={uid} p={p} now={now} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
