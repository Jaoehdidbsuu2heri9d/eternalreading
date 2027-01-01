import { motionSurface } from "@/hooks/use-near-viewport";
import { Boss, isFinalBoss, invaders, invaderColor, phaseOf } from "./rupture/Boss";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { useId, type CSSProperties } from "react";
import { useEncounter } from "./EternalAnomaly";
import { formatChapterNumber } from "@/lib/format";
import "./work-anomaly.css";

// Each half is mirrored about the centre. Only the pupils and eyelids move.
function Gaze({ boss }: { boss: string }) {
  const id = useId();
  const frost = boss === "Névara",
    eclipse = boss === "Nix",
    executioner = boss === "Orun";
  return (
    <svg viewBox="0 0 360 120" className="omen-gaze" aria-hidden="true" fill="none">
      <defs>
        <radialGradient id={id}>
          <stop stopColor="currentColor" stopOpacity=".65" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>
      {eclipse && (
        <g stroke="currentColor">
          <circle cx="180" cy="53" r="37" strokeDasharray="1 5" strokeWidth="5" />
          <circle cx="180" cy="53" r="31" fill="#100c21" />
          <path d="M158 32A30 30 0 1 0 207 67A32 32 0 0 1 158 32" fill="currentColor" />
        </g>
      )}
      {[false, true].map((mirror) => (
        <g key={String(mirror)} transform={mirror ? "translate(360 0) scale(-1 1)" : undefined}>
          <ellipse cx="96" cy="65" rx="98" ry="53" fill={"url(#" + id + ")"} />
          <g stroke="currentColor" strokeLinejoin="round">
            {frost ? (
              <path
                d="M20 48 48 46 36 24 71 43 84 6 95 44 114 29 117 56 152 68M67 76 71 103 86 82 101 114 111 81 124 96 135 77"
                fill="#101d30"
              />
            ) : executioner ? (
              <path
                d="M16 8 50 41 61 19 136 56 166 57 138 88 90 112 32 70 60 78ZM108 48 69 16M123 54 88 19"
                fill="#261707"
                strokeWidth="2"
              />
            ) : eclipse ? (
              <path d="M12 39Q81 3 142 58M32 83Q92 117 138 86M26 30l4 8 8 4-8 4-4 8-4-8-8-4 8-4Z" />
            ) : (
              <path
                d="M7 17Q29 45 73 41L55 18 117 49 108 32 155 68M39 75 74 88 67 82 119 97 111 86 147 78"
                strokeWidth="2"
              />
            )}
            <path d="M25 38Q82 41 155 75 69 109 25 38Z" fill="#090611" strokeWidth="3" />
            <g className="omen-lid">
              <path d="M43 51Q92 51 144 74Q79 94 43 51Z" fill="currentColor" />
              <circle cx="96" cy="68" r="15" fill="#180f24" strokeWidth="2" />
              {executioner ? (
                <path d="m96 56 8 12-8 12-8-12Z" fill="currentColor" />
              ) : (
                <path d="m96 51 5 17-5 17-5-17Z" fill="currentColor" />
              )}
              <circle cx="91" cy="63" r="3" fill="white" stroke="none" />
            </g>
            <path d="M53 51 31 45M148 74l13 1M58 74l-19 2" strokeWidth="2" />
          </g>
        </g>
      ))}
    </svg>
  );
}

export function WorkAnomaly({
  uid,
  slug,
  chapter,
}: {
  uid: string;
  slug: string;
  chapter: number | undefined;
}) {
  const { data } = useEncounter(uid);
  if (data?.state !== "active") return null;
  const boss = data.boss.split(",")[0]!;
  return (
    <section
      ref={motionSurface}
      aria-label="Anomalia na obra"
      className="work-omen"
      data-boss={boss}
      style={{ "--omen": invaderColor(data.boss) } as CSSProperties}
    >
      {isFinalBoss(data.boss) || invaders.includes(data.boss) ? (
        <Boss name={data.boss} phase={phaseOf(data.hp, data.maximum, data.boss)} />
      ) : (
        <Gaze boss={boss} />
      )}
      <div className="omen-copy">
        <span>Anomalia Eterna · {data.spear ? "∞ Vida infinita" : Math.ceil((data.hp * 100) / data.maximum) + "% de vida"}</span>
        <strong>{data.boss}</strong>
        {data.spear === "breach" ? (
          <Link to="/rpg" hash="anomalia">Aceitar Pacto do Criador <ArrowUpRight size={16} aria-hidden /></Link>
        ) : chapter !== undefined ? (
          <Link to="/ler/$obra/$capitulo" params={{ obra: slug, capitulo: String(chapter) }}>
            Comece a leitura para derrotá-
            {data.boss.includes(", a ") || boss === "Nix" || boss === "Névara" ? "la" : "lo"} · Cap.{" "}
            {formatChapterNumber(chapter)} <ArrowUpRight size={16} aria-hidden />
          </Link>
        ) : (
          <Link to="/explorar">
            Escolha outra obra para atacar <ArrowUpRight size={16} aria-hidden />
          </Link>
        )}
      </div>
    </section>
  );
}
