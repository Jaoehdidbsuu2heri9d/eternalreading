import { createFileRoute, Link, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Crown,
  Feather,
  Gem,
  Landmark,
  Mail,
  Orbit,
  ScrollText,
  ShoppingBag,
  Trophy,
} from "lucide-react";
import { useSession, useProfile } from "@/hooks/useAuth";
import { refreshCosmetics } from "@/lib/cosmetic-collections";
import {
  useBrief,
  action,
  dateAt,
  summary,
  view,
  type Home,
  type Run,
  type Rule,
} from "@/components/anniversary/api";
import { BallCountdown } from "@/components/anniversary/Invitation";
import { sealKey } from "@/components/anniversary/useBallTheme";
import { Activities, Gallery, History } from "@/components/anniversary/Activities";
import { Community } from "@/components/anniversary/Community";
import { BallAdmin } from "@/components/anniversary/BallAdmin";
import "@/components/anniversary/ball.css";

export const Route = createFileRoute("/_authenticated/aniversario")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "THE ANNIVERSARY — Nossa História · Eternal" }] }),
  component: Page,
});
const tabs = [
  ["Salão", Landmark],
  ["Biblioteca", BookOpen],
  ["Portal", Orbit],
  ["Coleção", ShoppingBag],
  ["Correio", Mail],
  ["Mural", Feather],
  ["Awards", Trophy],
  ["Coroação", Crown],
  ["Retrospectiva", ScrollText],
  ["Extrato", Gem],
] as const;
function Page() {
  const { user } = useSession();
  const { data } = useProfile(user);
  const brief = useBrief(user?.id);
  const hash = useRouterState({ select: (s) => s.location.hash });
  if (!user) return null;
  if (!brief.data)
    return brief.isError ? (
      <button onClick={() => void brief.refetch()}>Tentar novamente</button>
    ) : <p className="p-6 text-center" role="status">Consultando o evento…</p>;
  if (brief.data.day < 1 && !(brief.data.admin && hash === "gestao"))
    return brief.data.active ? (
      <BallCountdown data={brief.data} received={brief.dataUpdatedAt} />
    ) : (
      <section className="mx-auto max-w-lg px-4 py-16 text-center">
        <Mail className="mx-auto mb-4 text-primary" aria-hidden />
        <h1 className="text-2xl font-bold">Aniversário da Eternal</h1>
        <p className="mt-2 text-muted-foreground">O evento está fechado no momento.</p>
        <Link to="/inicio" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-secondary px-5 font-semibold">Voltar ao início</Link>
      </section>
    );
  return (
    <Ball key={user.id} uid={user.id} name={data?.display_name || data?.username || "Leitor"} />
  );
}
function Ball({ uid, name }: { uid: string; name: string }) {
  const qc = useQueryClient();
  const [tab, go] = useState("Salão"),
    [scene, show] = useState(""),
    [skip, hide] = useState(false);
  const [status, say] = useState(""),
    [busy, block] = useState(false);
  const lock = useRef(false);
  const homeQuery = useQuery({
    queryKey: ["ball", uid, "home"],
    queryFn: async () => {
      const state = await view<Home>("home");
      if (
        state.active &&
        state.day >= 1 &&
        state.day <= 6 &&
        (!state.introduced ||
          state.rules.some(
            (r) =>
              r.kind === "letter" &&
              r.day <= state.day &&
              state.day <= 6 &&
              !state.mail.some((m) => m.letter === r.id),
          ))
      ) {
        await action("enter");
        return view<Home>("home");
      }
      return state;
    },
    refetchInterval: 60000,
    retry: 1,
  });
  const home = homeQuery.data;
  useEffect(() => {
    if (home?.introduced) qc.setQueryData(sealKey(uid, home.start), true);
  }, [home?.introduced, home?.start, qc, uid]);
  useEffect(() => {
    if (!home?.active || home.day > 6) return;
    const time = Date.parse(home.serverTime);
    const until =
      Date.parse(home.start + "T00:00:00-03:00") + 86400000 * Math.max(0, home.day) - time;
    if (until > 65000 || until < 0) return;
    const timer = setTimeout(
      () => void qc.invalidateQueries({ queryKey: ["ball", uid] }),
      until + 200,
    );
    return () => clearTimeout(timer);
  }, [home, qc, uid]);
  useEffect(() => {
    if (scene !== "title") return;
    const timer = setTimeout(() => show(""), 1900);
    return () => clearTimeout(timer);
  }, [scene]);
  if (!home)
    return (
      <section className="ball">
        <h2>
          {homeQuery.isError ? "O salão ainda não está disponível." : "Preparando seu convite…"}
        </h2>
        {homeQuery.isError && (
          <button onClick={() => void homeQuery.refetch()}>Tentar novamente</button>
        )}
      </section>
    );
  const cfg = home.rules.find((r) => r.id === "ball")!;
  const live = home.day >= 1 && home.day <= 6 && home.active;
  const days = home.rules.filter((r) => r.kind === "day");
  const got = (r: Rule) => home.log.some((l) => l.ref === r.id);
  const balance = home.log.reduce((s, x) => s + x.amount, 0);
  const run: Run = async (op, key = "", payload = {}) => {
    if (lock.current) return false;
    lock.current = true;
    block(true);
    say("");
    try {
      const res = await action(op, key, payload);
      if (op === "intro") qc.setQueryData(sealKey(uid, home.start), true);
      const rule = home.rules.find((r) => r.id === key);
      if (op !== "intro")
        say(
          op === "letter" && rule
            ? rule.body.replaceAll("{nome}", name) + " · " + summary(home, rule.spec)
            : [
                op === "shop" ? "Compra concluída" : op === "draw" ? res.result : "Registrado",
                summary(home, { amount: res.amount ?? 0, items: res.items ?? [] }),
              ]
                .filter(Boolean)
                .join(" · "),
        );
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["ball", uid] }),
        res.items?.length ? refreshCosmetics(qc) : null,
      ]);
      if (op === "day" && rule?.day === 6) show("end");
      return true;
    } catch (e) {
      say(e instanceof Error ? e.message : "Tente novamente.");
      return false;
    } finally {
      block(false);
      lock.current = false;
    }
  };
  const controls = { home, uid, busy, live, run };
  if (home.day < 1)
    return home.admin ? (
      <div className="ball">
        {status && <p role="status">{status}</p>}
        <BallAdmin {...controls} />
      </div>
    ) : null;
  const sealed = live && !home.introduced;
  const intro = !skip && sealed;
  function open(jump = false) {
    hide(true);
    if (!jump && sealed) void run("intro");
    show(jump ? "" : "title");
  }
  const style = {
    backgroundImage: `linear-gradient(90deg,#0d081ff0,transparent 98%),linear-gradient(0deg,#0c091c90,transparent 60%),url("${cfg.spec.image}")`,
  };
  const choose = (next: string) => {
    go(next);
    say("");
  };
  return (
    <div className="ball">
      {(intro || scene) && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          className={"ball-scene " + (scene === "end" ? "finale" : "")}
          aria-modal="true"
          aria-label="Convite real"
          onCancel={(e) => {
            e.preventDefault();
            open(true);
          }}
        >
          <div className="ball-castle" style={style} />
          <div className="ball-dust" />
          {scene === "end" ? (
            <div className="letter">
              <Crown />
              <small>A última página</small>
              <h2>Parte da Nossa História</h2>
              <p>
                {name}, o castelo vai apagar suas luzes. O que você ajudou a construir fica com a
                gente.
              </p>
              <p>{summary(home, days.find((r) => r.day === 6)?.spec ?? {})}</p>
              <button
                onClick={() => {
                  show("");
                  choose("Retrospectiva");
                }}
              >
                Ver minha retrospectiva
              </button>
            </div>
          ) : scene === "title" ? (
            <h1>
              {cfg.name.toUpperCase()}
              <em>{cfg.body}</em>
            </h1>
          ) : (
            <div className="letter">
              <Mail />
              <small>Um convite real para</small>
              <h2>{name}</h2>
              <p>Há uma cadeira reservada para você no baile das seis noites.</p>
              <button disabled={busy} onClick={() => open()}>
                Romper o lacre
              </button>
            </div>
          )}
          <button className="skip" onClick={() => open(true)}>
            Pular
          </button>
        </dialog>
      )}
      <header style={style}>
        <div className="ball-dust" />
        <small>Clube Eterno · III aniversário</small>
        <h1>
          {cfg.name.toUpperCase()}
          <em>{cfg.body}</em>
        </h1>
        <p>
          {dateAt(home.start, 1)} a {dateAt(home.start, 6)} de {dateAtYear(home.start)} · Brasília
        </p>
        {!home.active ? (
          <b>Evento pausado</b>
        ) : home.day > 6 ? (
          <b>O baile terminou · Seu acervo permanece</b>
        ) : (
          <b>Noite {home.day} de 6</b>
        )}
        {home.active && home.day >= 1 && (
          <button className="replay" onClick={() => show("invite")}>
            {live && !home.introduced ? "Abrir convite" : "Rever convite"}
          </button>
        )}
      </header>
      <div className="ball-strip">
        <span>
          <Gem size={18} />
          {balance.toLocaleString("pt-BR")} Cristais da Celebração
        </span>
        <span>
          {home.metrics["days"]}/6 presentes · {home.items.filter((i) => i.owned).length} peças
        </span>
      </div>
      <nav aria-label="Salas do baile">
        {tabs.map(([t, Icon]) => (
          <button key={t} aria-pressed={t === tab} onClick={() => choose(t)}>
            <Icon size={15} />
            {t}
          </button>
        ))}
        {home.admin && (
          <button onClick={() => choose("Administração")} aria-pressed={tab === "Administração"}>
            Administração
          </button>
        )}
      </nav>
      {status && (
        <div className="ball-status" role="status">
          {status}
          <button onClick={() => say("")} aria-label="Fechar mensagem">
            ×
          </button>
        </div>
      )}
      {tab === "Salão" && (
        <>
          <div className="ball-heading">
            <small>O grande baile</small>
            <h2>Seis noites, uma história</h2>
            <p>
              {name}, cada presente fica disponível apenas na sua data. As outras atividades seguem
              abertas até a última noite.
            </p>
          </div>
          <div className="ball-strip">
            <button onClick={() => choose("Correio")}>
              Cartas por abrir · {home.mail.filter((m) => !m.opened).length}
            </button>
            <button onClick={() => choose("Portal")}>Ver giros e baús</button>
            <button onClick={() => choose("Coleção")}>Conhecer os conjuntos</button>
            <button onClick={() => choose("Retrospectiva")}>Meu ano na Eternal</button>
          </div>
          <div className="ball-grid">
            {days.map((r) => (
              <article key={r.id} className={live && home.day === r.day ? "today" : ""}>
                <small>
                  {dateAt(home.start, r.day)} · Capítulo 0{r.day}
                </small>
                <h3>{r.name}</h3>
                <p>{r.body}</p>
                <strong>{summary(home, r.spec)}</strong>
                <button
                  disabled={!live || busy || got(r) || home.day !== r.day}
                  onClick={() => void run("day", r.id)}
                >
                  {got(r)
                    ? "Presente recebido"
                    : r.day < home.day
                      ? "Noite encerrada"
                      : r.day === home.day
                        ? "Abrir presente"
                        : "Aguardando abertura"}
                </button>
                {r.day === 6 && home.day >= 6 && (
                  <button onClick={() => show("end")}>Ver encerramento</button>
                )}
              </article>
            ))}
          </div>
        </>
      )}
      {["Salão", "Biblioteca", "Portal", "Correio"].includes(tab) && (
        <Activities {...controls} name={name} tab={tab} />
      )}
      {tab === "Coleção" && <Gallery {...controls} />}
      {tab === "Extrato" && <History home={home} />}
      {["Mural", "Awards", "Coroação", "Retrospectiva"].includes(tab) && (
        <Community {...controls} key={tab} tab={tab} />
      )}
      {tab === "Administração" && home.admin && <BallAdmin {...controls} />}
    </div>
  );
}
function dateAtYear(s: string) {
  return s.slice(0, 4);
}
