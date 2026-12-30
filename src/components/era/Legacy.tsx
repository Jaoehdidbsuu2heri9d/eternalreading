import { motionSurface } from "@/hooks/use-near-viewport";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Award, Download, Share2 } from "lucide-react";
import { toast } from "sonner";
import { classes, type Hero } from "@/lib/rpg";
import { era, firstDawn } from "@/lib/era";
import { refreshCosmetics } from "@/lib/cosmetic-collections";
import { Boss, devourer, phaseOf } from "../rupture/Boss";
import { StarSeal, starColors } from "./StarSeal";

type RecordCard = {
  username: string;
  serial: number | null;
  joined: string;
  chapters: number;
  position: number | null;
  streak: number;
  first_work: string | null;
  role_name: Hero["role"] | null;
  measured: boolean;
  victories: number;
};
type Epoch = {
  archive: RecordCard | null;
  stars: number;
  owned: number;
  total: number;
  level: number;
  day: number;
  paused?: boolean;
  finalToday?: boolean;
  finalEnded?: boolean;
  reads: number;
  days: number;
  books: number;
  claimed: string[];
  amount: number;
  newcomer: boolean;
  wall: { username: string; chapters: number; position: number | null }[];
  pioneers: { username: string; moment: string }[];
  boss: null | {
    won: boolean;
    max: number;
    hp: number;
    fighters: number;
    hits: number;
    cancelled: boolean;
  };
};
const fmt = (n: number) => n.toLocaleString("pt-BR");
const date = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
function Certificate({ record: r }: { record: RecordCard }) {
  const [work, show] = useState(false);
  const [file, prepare] = useState<File | null>(null);
  const stats = [
    ["Entrada", date(r.joined)],
    ["Capítulos", fmt(r.chapters)],
    ["Posição", r.position ? "#" + fmt(r.position) : "Sem posição"],
    ["Maior sequência", r.streak + " dias"],
    ["Vitórias", fmt(r.victories)],
    [
      r.measured ? "Classe mais usada*" : "Última classe registrada",
      r.role_name ? (classes[r.role_name]?.name ?? "—") : "—",
    ],
    ...(work ? [["Primeira obra", r.first_work ?? "Sem registro"]] : []),
  ];
  const serial = r.serial ? " · Nº " + String(r.serial).padStart(4, "0") : "";
  async function create() {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const glow = ctx.createRadialGradient(600, 0, 50, 600, 400, 1000);
    glow.addColorStop(0, "#4d2865");
    glow.addColorStop(1, "#0d0a1a");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1200, 1350);
    ctx.strokeStyle = "#eec689";
    ctx.lineWidth = 3;
    for (const pad of [32, 48]) ctx.strokeRect(pad, pad, 1200 - pad * 2, 1350 - pad * 2);
    ctx.textAlign = "center";
    function text(t: string, y: number, size: number, color = "#ffd897") {
      ctx!.fillStyle = color;
      ctx!.font = "bold " + size + "px Georgia,serif";
      ctx!.fillText(t, 600, y, 1030);
    }
    text("✦", 165, 84);
    text("ETERNAL READING" + serial, 232, 34);
    text("Fundador da primeira era", 348, 71);
    text("@" + r.username, 450, 62, "#ffffff");
    stats.forEach(([label, value], i) =>
      text(label + "  ·  " + value, 560 + i * 87, 39, "#f3eaff"),
    );
    if (r.measured) text("* Leituras registradas desde a instalação do legado", 1180, 25);
    text("BETA   ✦   30 DE DEZEMBRO DE 2026", 1253, 31);
    canvas.toBlob((blob) => {
      if (blob) prepare(new File([blob], "Eternal-beta.png", { type: "image/png" }));
      else toast.error("Não foi possível gerar o certificado.");
    });
  }
  async function send() {
    if (!file) return;
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    const a = document.createElement("a");
    a.download = file.name;
    a.href = URL.createObjectURL(file);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  return (
    <article ref={motionSurface} className="epoch-certificate">
      <Award size={40} className="mx-auto" />
      <small>Fundador da primeira era{serial}</small>
      <h2>@{r.username}</h2>
      <dl>
        {stats.map(([key, v]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {r.measured && <p>* Leituras registradas desde a instalação do legado.</p>}
      <label>
        <input
          type="checkbox"
          checked={work}
          onChange={(e) => {
            show(e.target.checked);
            prepare(null);
          }}
        />{" "}
        Incluir a primeira obra no certificado
      </label>
      <button onClick={file ? send : create}>
        {file ? (
          <>
            <Share2 size={17} />
            Salvar ou compartilhar PNG
          </>
        ) : (
          <>
            <Download size={17} />
            Gerar certificado
          </>
        )}
      </button>
    </article>
  );
}
const honors = [
  "Andarilho Celeste",
  "Vigia Lunar",
  "Herdeiro Astral",
  "Arconte Solar",
  "Soberano do Infinito",
];
export function Legacy({ uid, prestige }: { uid: string; prestige: boolean }) {
  const [term, search] = useState(""),
    client = useQueryClient();
  const key = ["epoch", uid, term];
  const q = useQuery({
    queryKey: key,
    queryFn: () => era<Epoch>("legacy", { term }),
    retry: 1,
    staleTime: 30000,
    refetchInterval: (q) =>
      q.state.data?.finalToday
        ? 30000
        : q.state.data?.day === 0 && !q.state.data.paused
          ? 60000
          : false,
  });
  const take = useMutation({
    mutationFn: (code: string) => era<Epoch>(code === "prestige" ? code : "claim", { code, term }),
    onSuccess: (v, code) => {
      client.setQueryData(key, v);
      void client.invalidateQueries({ queryKey: ["epoch", uid] });
      if (code === "prestige") {
        void refreshCosmetics(client);
        toast.success("Peças liberadas em Personalizar.");
      } else {
        for (const name of ["wallet", "coin-history"])
          void client.invalidateQueries({ queryKey: [name, uid] });
        toast.success(v.amount ? "+" + v.amount + " Eternal Coins" : "Prêmio já recebido.");
      }
    },
    onError: () => {
      toast.error("Confira a disponibilidade do prêmio.");
      void q.refetch();
    },
  });
  const v = q.data;
  if (!v)
    return q.isError ? (
      <button onClick={() => void q.refetch()}>Recarregar legado</button>
    ) : (
      <p role="status">Consultando a primeira era…</p>
    );
  const b = v.boss;
  const ended = v.finalEnded ?? v.day > 0;
  if (prestige)
    return (
      <>
        <div className="epoch-line">
          <strong>
            Nível {v.level} · {fmt(v.total)} capítulos
          </strong>
          <span>{v.stars} / 5 ★</span>
        </div>
        <p>
          Ao chegar ao nível 100, todas as leituras validadas contam para o prestígio. Cada estrela
          libera moldura, título com cor de nome e brasão. Você mantém os anteriores.
        </p>
        <div className="epoch-path">
          {honors.map((name, i) => (
            <article ref={motionSurface} key={name} style={{ color: starColors[i] }}>
              <div className="epoch-token">
                <StarSeal stage={i + 1} active={i + 1 <= v.stars} />
                {i + 1}
              </div>
              <small>{"★".repeat(i + 1)}</small>
              <strong>{i < v.stars ? name : "Título secreto"}</strong>
              <p>{i === 0 ? "Nível 100" : fmt(i * 500) + " capítulos"}</p>
              <progress
                max={i ? 500 * i : 100}
                value={i ? v.total : v.level}
                aria-label={"Estrela " + (i + 1)}
              />
            </article>
          ))}
        </div>
        <div className="epoch-tools">
          {v.owned < v.stars && (
            <button disabled={take.isPending} onClick={() => take.mutate("prestige")}>
              Resgatar peças disponíveis
            </button>
          )}
          <Link to="/personalizar">Abrir inventário →</Link>
        </div>
      </>
    );
  const tasks: [string, string, number, number, number][] = [
    ["first", "Primeiro capítulo", v.reads, 1, 2],
    ["explore", "Conheça três obras", v.books, 3, 4],
    ["return", "Leia em três dias", v.days, 3, 6],
    ["marathon", "Complete vinte capítulos", v.reads, 20, 8],
  ];
  if (v.newcomer) tasks.unshift(["welcome", "Boas-vindas", 1, 1, 5]);
  if (b?.hits)
    tasks.unshift([
      "final",
      "Ataques na despedida · " + b.hits,
      1,
      1,
      b.hits >= 15 ? 12 : b.hits >= 5 ? 7 : 3,
    ]);
  if (b?.won) tasks.unshift(["victory", "Vitória coletiva", 1, 1, 5]);
  return (
    <>
      {v.day <= 0 && (
        <p>
          O Primeiro Alvorecer começa em {firstDawn.opening}. O mural e as recompensas serão
          liberados na estreia. A edição de fundador vale para cadastros até 30/12/2026, no horário
          de Brasília.
        </p>
      )}
      {!b && !ended && v.day <= 0 && (
        <article ref={motionSurface} className="epoch-boss">
          <Boss name={devourer} phase={1} />
          <small>30 de dezembro · Cinco fases</small>
          <h2>{devourer}</h2>
          <p>
            Termine capítulos para atacar com as suas habilidades. Cada golpe soma pontos para a sua
            guilda e ajuda todos os leitores a vencer.
          </p>
          <Link className="inline-block py-3" to="/explorar">
            Escolher uma obra →
          </Link>
        </article>
      )}
      {b && (
        <article
          ref={motionSurface}
          className="epoch-boss"
          data-ended={ended || b.won || b.cancelled}
        >
          <Boss name={devourer} phase={phaseOf(b.hp, b.max, devourer)} />
          <small>
            {b.won
              ? "Vitória coletiva"
              : b.cancelled
                ? "Encerrado pela equipe"
                : ended
                  ? "Derrota coletiva"
                  : "Última anomalia"}
          </small>
          <h2>{devourer}</h2>
          {!b.won && !b.cancelled && !ended && (v.finalToday ?? v.day === 0) && (
            <>
              <p>Fase {phaseOf(b.hp, b.max, devourer)} de 5 · Conclua um capítulo para atacar.</p>
              <progress
                className="w-full"
                value={b.hp}
                max={b.max}
                aria-label="Vida do Devorador"
              />
            </>
          )}
          <p>
            {fmt(b.fighters)} participantes · {fmt(b.hits)} golpes seus · {fmt(b.hp)} / {fmt(b.max)}{" "}
            PV
          </p>
          <Link to="/rpg" hash="anomalia">
            Ver batalhas e recompensas →
          </Link>
        </article>
      )}
      {v.day <= 0 && (
        <div className="epoch-line">
          <span>
            1, 5 e 15 golpes valem 3, 7 ou 12 EC no lançamento. Vitória libera mais 5 EC para todos.
          </span>
          <Link to="/rpg" hash="anomalia">
            Ver anomalia
          </Link>
        </div>
      )}
      {v.day > 0 && v.day <= 7 && (
        <section>
          <h2>Missões do Alvorecer</h2>
          <p>
            Dia {v.day} de 7 · Baús e prêmios diários na página inicial. Resgates até{" "}
            {firstDawn.closing}.
          </p>
          {tasks.map(([code, label, count, goal, amount]) => (
            <div className="epoch-line" key={code}>
              <strong>{label}</strong>
              <button
                disabled={take.isPending || count < goal || v.claimed.includes(code)}
                onClick={() => take.mutate(code)}
              >
                {v.claimed.includes(code)
                  ? "Recebido"
                  : (count < goal ? count + "/" + goal : "Resgatar") + " · " + amount + " EC"}
              </button>
            </div>
          ))}
        </section>
      )}
      {v.archive && <Certificate record={v.archive} />}
      {v.day > 0 && (
        <>
          <section>
            <h2>Mural dos fundadores</h2>
            <p>Top 50 da beta. Busque qualquer fundador pelo nome de usuário.</p>
            <form
              className="epoch-tools"
              onSubmit={(e) => {
                e.preventDefault();
                search(String(new FormData(e.currentTarget).get("user")).trim().replace(/^@/, ""));
              }}
            >
              <input
                aria-label="Buscar fundador"
                name="user"
                placeholder="@usuário"
                maxLength={64}
              />
              <button>Buscar</button>
              <button type="reset" onClick={() => search("")}>
                Top 50
              </button>
            </form>
            {!v.wall.length && <p>Nenhum fundador encontrado.</p>}
            {v.wall.map((x) => (
              <Link
                className="epoch-line"
                to="/perfil/$username"
                params={{ username: x.username }}
                key={x.username}
              >
                <span>
                  {x.position ? "#" + x.position + " · " : ""}@{x.username}
                </span>
                <strong>{fmt(x.chapters)} capítulos</strong>
              </Link>
            ))}
          </section>
          <section>
            <h2>Os primeiros da versão 1.0</h2>
            <p>Os 20 primeiros a concluir um capítulo na semana de lançamento.</p>
            {v.pioneers.map((x, i) => (
              <Link
                className="epoch-line"
                key={x.username}
                to="/perfil/$username"
                params={{ username: x.username }}
              >
                <strong>
                  #{i + 1} · @{x.username}
                </strong>
                {date(x.moment)}
              </Link>
            ))}
          </section>
        </>
      )}
    </>
  );
}
