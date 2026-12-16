import type { CSSProperties } from "react";
import "./frame-accents.css";

// All coordinates are local to the rim. The caller clips the inside of the portrait.
const motifs: Record<string, string> = {
  fire: "ember",
  phoenix: "ember",
  halloween: "ember",
  kitsune: "ember",
  ice: "snow",
  christmas: "snow",
  sakura: "petal",
  moonlit: "petal",
  nature: "leaf",
  electric: "bolt",
  galaxy: "star",
  royal: "star",
  dark: "crystal",
  dragon: "crystal",
  magic: "crystal",
  cat: "paw",
  bunny: "heart",
  easter: "heart",
  phantom: "spirit",
  "lunar-carpa": "bubble",
  "lunar-espelho": "star",
  "rubro-bordo": "leaf",
  "rubro-selo": "ember",
  "baile-safira": "butterfly",
  "baile-tiara": "star",
  "baile-renda": "petal",
  "baile-eclipse": "butterfly",
  "reliquia-namorados-frame": "heart",
  "reliquia-verao-frame": "bubble",
  "reliquia-ano-novo-frame": "star",
  "reliquia-carnaval-frame": "crystal",
};

function Particle({ kind }: { kind: string }) {
  switch (kind) {
    case "ember":
      return (
        <>
          <path d="M0 4C-6 1 0-3-1-6Q3-4 2-1L3-2Q5 2 0 4" fill="currentColor" />
          <path d="M0 3Q-2 1 .6-2Q2 1 0 3" fill="#fff4ba" />
        </>
      );
    case "snow":
      return (
        <path
          d="M0-5V5M-4.33-2.5 4.33 2.5M-4.33 2.5 4.33-2.5M-1.4-4 0-2.8 1.4-4M-1.4 4 0 2.8 1.4 4"
          fill="none"
          stroke="#effeff"
          strokeWidth="1.2"
        />
      );
    case "petal":
      return (
        <>
          <path d="M0 4Q-6-1-2.5-5L0-3 2-5Q6 1 0 4" fill="currentColor" />
          <path d="M0 3Q-2 1-1-2" fill="none" stroke="#ffe1eb" strokeWidth="1.2" />
        </>
      );
    case "leaf":
      return (
        <>
          <path d="M-3 4Q-6-2 4-5Q6 4-3 4" fill="currentColor" />
          <path d="M-3 4 2-2" stroke="#fff4cc" />
        </>
      );
    case "crystal":
      return (
        <>
          <path d="M0-5 3 0 0 5-3 0Z" fill="currentColor" />
          <path d="M0-4 0 3-2 0Z" fill="white" />
        </>
      );
    case "paw":
      return (
        <g fill="#ffd3e2">
          <path d="M-3 2Q0-3 3 2Q4 4 0 3Q-4 4-3 2" />
          <circle cx="-3" cy="-1.5" r="1" />
          <circle cy="-3" r="1.2" />
          <circle cx="3" cy="-1.5" r="1" />
        </g>
      );
    case "heart":
      return <path d="M0 4C-9-1-3-6 0-2C3-6 9-1 0 4Z" fill="#ff91bd" />;
    case "spirit":
      return (
        <>
          <path d="M-3 4V-1a3 3 0 0 1 6 0V4L1 2 0 4-1 2Z" fill="#e8ddff" />
          <path stroke="#39205b" strokeWidth="1.1" d="M-1-1V0M1-1V0" />
        </>
      );
    case "bolt":
      return <path d="M1-5-4 1H0L-1 5 4-1H0Z" fill="white" stroke="currentColor" />;
    case "bubble":
      return (
        <>
          <circle r="3.5" fill="currentColor" fillOpacity=".4" stroke="#cfffff" />
          <path d="M-2 0Q-2-2 0-2" stroke="white" strokeWidth="1.2" />
        </>
      );
    case "butterfly":
      return (
        <g className="frame-wings">
          <path
            d="M0 1C-2-5-9-7-5-1L-3 0Q-6 4-3 4Q-1 4 0 1C2 6 6 4 3 0L5-1C9-7 2-5 0 1Z"
            fill="currentColor"
          />
          <path d="M0 2V-1" stroke="#fff8dc" strokeWidth="1.2" />
        </g>
      );
    default:
      return <path d="M0-6 1.25-1.3 5 0 1.25 1.3 0 6-1.25 1.3-5 0-1.25-1.3Z" fill="#fffde7" />;
  }
}

// Each pair travels along opposite edges, out of phase, without crossing the photo.
const points = [
  [9, 43],
  [91, 57],
  [18, 77],
  [82, 23],
  [30, 13],
  [70, 87],
] as const;

export function FrameAccents({
  theme,
  slug,
  motion,
  compact,
  limited,
  radius,
}: {
  theme: string;
  slug?: string | null | undefined;
  motion: string;
  compact: boolean;
  limited: boolean;
  radius: number;
}) {
  const kind = (slug && Object.hasOwn(motifs, slug) && motifs[slug]) || motifs[theme] || "star";
  const falling = ["snow", "petal", "leaf", "heart"].includes(kind);
  const period =
    motion === "spin" ? 3.6 : motion === "shimmer" ? 4.8 : motion === "drift" ? 7.5 : 6;
  const phase = (slug ?? theme).split("").reduce((v, c) => (v * 31 + c.charCodeAt(0)) % 97, 0);
  const count = compact ? 0 : limited ? 2 : kind === "snow" || kind === "ember" ? 6 : 4;
  return (
    <g
      className="frame-accents"
      data-particle={kind}
      data-fall={falling}
      style={
        {
          "--trail-period": period + "s",
          "--trail-delay": -(phase / 97) * period + "s",
        } as CSSProperties
      }
    >
      <g className="frame-comet">
        <circle
          cx="50"
          cy="50"
          r={radius}
          pathLength="100"
          stroke="currentColor"
          strokeWidth={compact ? 3 : 2.4}
          strokeDasharray="16 84"
          opacity=".55"
          transform="rotate(-57.6 50 50)"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          pathLength="100"
          stroke="#fffade"
          strokeWidth={compact ? 1.8 : 1.1}
          strokeDasharray="7 93"
          transform="rotate(-25.2 50 50)"
        />
        <g transform={`translate(${50 + radius} 50)`}>
          <path
            fill="#fff"
            stroke="currentColor"
            strokeWidth=".55"
            d="M0-6 1-1 4.5 0 1 1 0 6-1 1-4.5 0-1-1Z"
          />
        </g>
        {!compact && <circle cx={50 - radius} cy="50" r="1.8" fill="#fff" stroke="currentColor" />}
      </g>
      {points.slice(0, count).map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${i < 2 ? 1 : 0.72})`}>
          <g className="frame-mote" style={{ animationDelay: -(i * 0.71 + phase * 0.03) + "s" }}>
            <Particle kind={kind} />
          </g>
        </g>
      ))}
    </g>
  );
}
