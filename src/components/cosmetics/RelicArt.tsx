import { useId, type CSSProperties } from "react";
import type { Relic } from "@/lib/frame-style";
import "./relic.css";

// The charm is drawn once per SVG. The frame and entrance share its enamel and silhouette.
const designs: Record<
  Relic,
  { gem: string; crest: string; body: string; detail: string; count: number }
> = {
  cat: {
    gem: "#ffedbb",
    count: 5,
    crest: "M15-46 Q33-61 41-57 Q48-44 40-24 L35-37 37-49 24-43Z",
    body: "M-12-2 L-12-13 -4-8 Q0-10 4-8 L12-13 12-1 C17 15-17 15-12-2Z",
    detail: "M-8-3h3v4h-3zM5-3h3v4H5zM-2 2h4L0 5Z M-9-9l4 3-4 1zM9-9 5-6 9-5Z",
  },
  bunny: {
    gem: "#ffe2f6",
    count: 4,
    crest: "M13-47 C12-76 23-76 26-60 Q28-51 23-43 Q23-58 18-59 L19-46Z",
    body: "M-8-4C-19-24-3-26-2-6H2C4-27 18-23 8-4C21 13-20 13-8-4Z",
    detail: "M-7-1h3v4h-3zM4-1h3v4H4zM-2 3h4L0 5Z M-8-16Q-4-15-5-7ZM8-16Q4-15 5-7Z",
  },
  berry: {
    gem: "#aaf69d",
    count: 7,
    crest: "M13-47 Q16-57 31-58L27-51 Q42-53 47-41 L38-41 Q48-35 46-25 L33-37Z",
    body: "M0 14 Q-23-10-3-8 L0-6 3-8 Q23-10 0 14Z",
    detail: "M0-6l-9-6 7 1 2-5 2 5 8-1-7 5 2 4-5-2-5 2 1-4Z M-6-2h2v3h-2zM4-2h2v3H4zM-1 4h2v3h-2Z",
  },
  jelly: {
    gem: "#fea1ef",
    count: 5,
    crest: "M9-48 C27-73 55-41 51-14 C44-37 39-50 25-49 Q43-41 41-25 L28-37Z",
    body: "M-14 0 C-14-19 13-20 14 0 Q11 5 7 1 Q3 6 0 1 Q-5 6-7 1 Q-11 5-14 0Z M-9 1Q-3 9-10 14Q-6 9-12 2ZM1 1Q8 9 0 16Q4 9-2 2ZM8 1Q15 8 9 12L6 2Z",
    detail: "M-7-5h3v4h-3zM4-5h3v4H4zM-9-7Q-5-15 2-11Z",
  },
  sakura: {
    gem: "#ffdc7c",
    count: 9,
    crest: "M6-48 Q23-51 29-62 L28-51 42-53 34-46Q48-46 51-36L40-38 43-26 27-39Z",
    body: "M0-12C9-19 9-8 5-5C14-10 18-1 12 0Q12 7 5 3Q15 11 7 13Q0 14 0 5Q-2 16-8 12Q-16 10-5 3Q-14 7-13 0Q-19-8-5-5Q-9-18 0-12Z",
    detail: "M0-8 2-2 9-3 3 1 5 7 0 3-5 7-3 1-9-3-2-2Z",
  },
  heart: {
    gem: "#ffdf95",
    count: 6,
    crest: "M17-45C35-43 45-51 52-57Q51-44 41-39L50-41Q46-32 39-32L46-31Q45-24 40-22Z",
    body: "M0 13C-3 9-20 0-12-9Q-5-15 0-6Q6-15 12-9C20 0 3 9 0 13Z",
    detail: "M-10-4Q-9-11-4-7L-8-1Z M1 8L10-1 6 6Z",
  },
  koi: {
    gem: "#fff1ce",
    count: 5,
    crest: "M4-49C26-55 54-67 44-38Q43-54 31-49Q51-41 46-22Q30-45 4-49Z",
    body: "M-5 5 C-18-9 8-19 11-8 Q14 2 1 5 L5 14-4 10-14 12Z",
    detail: "M-6-6 Q-4 0 6 1L1 5-5 4Z M-1-12Q6-11 10-4L12-10Z M5-7a2 2 0 1 0 1 0Z",
  },
  moth: {
    gem: "#ebbcff",
    count: 4,
    crest: "M24-42 Q34-54 51-51Q50-34 41-31Q53-33 51-20L45-9Q46-23 36-29Z",
    body: "M0-2Q-6-13-16-11Q-16-1-9 1Q-15 9-8 11Q-4 12 0 4Q8 17 11 7Q13 4 9 1Q16-2 16-11Q6-13 0-2Z",
    detail: "M0-6 2 0 0 9-2 0Z M-13-8-4-2-10-3ZM13-8 4-2 10-3Z M-9 5l2-2 2 2-2 3ZM9 5 7 3 5 5 7 8Z",
  },
  bolt: {
    gem: "#fffbd0",
    count: 6,
    crest: "M8-49 43-61 29-45 56-47 42-28 50-30 45-13 36-32 43-39 19-40 26-50Z",
    body: "M2-16 12-16 4-3 12-3-7 18-2 3-11 3Z",
    detail: "M5-13-5 0H3L-2 9 9-2H1Z",
  },
  frost: {
    gem: "#ebffff",
    count: 6,
    crest: "M9-49 18-61 20-46 39-61 35-40 54-43 44-26 57-29 48-9 34-33Z",
    body: "M0-17 4-7 13-9 9 0 14 9 4 7 0 17-4 7-14 9-9 0-14-9-4-7Z",
    detail: "M0-13 2-2 10-6 4 0 10 6 2 2 0 13-2 2-10 6-4 0-10-6-2-2Z",
  },
  oni: {
    gem: "#ffde80",
    count: 3,
    crest: "M18-44Q38-43 41-67Q53-51 40-29L43-42Q34-35 28-39ZM42-23 58-37 51-12Z",
    body: "M-12-15-4-8H4L12-15 10-4 13 1 7 5 5 13-5 13-7 5-13 1-10-4Z",
    detail: "M-10-5-2-1-5 2-9 0ZM10-5 2-1 5 2 9 0Z M-6 5H6L4 10 2 7-2 7-4 10Z M0-8 2-6 0-3-2-6Z",
  },
  eclipse: {
    gem: "#ffe294",
    count: 8,
    crest: "M0-48 6-63 11-49 22-59 24-44 42-51 36-36 55-37 44-24 61-18 48-10Z",
    body: "M0-17 4-9 12-12 9-4 17 0 9 4 12 12 4 9 0 17-4 9-12 12-9 4-17 0-9-4-12-12-4-9Z",
    detail: "M0-9a9 9 0 1 0 .01 0Z",
  },
  raven: {
    gem: "#e2dfff",
    count: 7,
    crest: "M13-47Q36-42 55-59L50-42 58-49 49-32 56-37 48-21 54-26 50-9 37-30Z",
    body: "M0-3Q6-9 7-2Q16-3 18-12Q18-1 10 3L15 2 5 6 6 13 0 10-8 14-4 5Q-16 2-19-12Q-11-3 0-3Z",
    detail: "M-12-4-2 1-6 1ZM12-3 3 2 10 1ZM3-4h2v2H3Z",
  },
  kraken: {
    gem: "#afffd2",
    count: 5,
    crest:
      "M10-47C28-47 32-68 47-52C59-36 37-31 40-44Q45-38 46-46C37-58 39-33 29-36ZM44-22Q67-33 53 1Q57-23 47-12Z",
    body: "M-8 0C-18-18 18-18 8 0Q19 10 15 1Q22 15 8 8Q4 6 9 15Q0 12 0 5Q-6 18-8 12Q-4 11-7 6Q-17 14-16 1Q-13 9-8 0Z",
    detail: "M-8-5-1-2-4 0-7-1ZM8-5 1-2 4 0 7-1Z M0 0 2 2 0 5-2 2Z",
  },
  rose: {
    gem: "#ffd797",
    count: 8,
    crest: "M7-48 27-55 21-48 45-58 34-41 52-46 40-31 56-31 44-17 33-35Z",
    body: "M0-12Q12-16 11-6Q19-3 11 6Q9 16 0 11Q-9 16-11 6Q-18 1-11-7Q-11-15 0-12Z",
    detail:
      "M-9-6Q5-14 7-3Q8 4 0 5Q-7 5-4-3Q2-8 4 0Q1-5-2-1Q-2 5 3 2Q10-8-9-6ZM-9-3Q-7 12 8 4Q-6 17-9-3Z",
  },
  time: {
    gem: "#ffe297",
    count: 4,
    crest: "M6-50 14-59 24-44 34-57 38-39 53-39 45-24 58-20 48-7 34-33Z",
    body: "M-11-13H11L9-6 3 0 9 6 11 13H-11L-9 6-3 0-9-6Z",
    detail: "M-12-15H12V-12H-12ZM-12 15H12V12H-12Z M-6-7H6L0 0Z M0 4 7 10H-7Z",
  },
};

function Enamel({ kind, id }: { kind: Relic; id: string }) {
  const { gem, body, detail } = designs[kind];
  return (
    <defs>
      <linearGradient id={id} x1="18%" y1="0%" x2="74%" y2="100%">
        <stop stopColor="#fffde8" />
        <stop offset=".22" stopColor="currentColor" />
        <stop offset=".45" stopColor={gem} />
        <stop offset=".56" stopColor="#fffcf6" />
        <stop offset=".68" stopColor="currentColor" />
        <stop offset="1" stopColor={gem} />
      </linearGradient>
      <radialGradient id={id + "face"} cx=".4" cy=".3" r=".82">
        <stop stopColor="white" />
        <stop offset=".45" stopColor="currentColor" />
        <stop offset="1" stopColor="#402044" />
      </radialGradient>
      <g id={id + "charm"} strokeLinejoin="round">
        <path d={body} stroke="#26142f" strokeWidth="2.4" />
        <path d={body} fill={"url(#" + id + "face)"} stroke={gem} strokeWidth="1.15" />
        <path
          d={detail}
          fill={["cat", "bunny", "jelly", "eclipse", "rose"].includes(kind) ? "#301631" : gem}
        />
        {kind === "eclipse" && <path d="M3-8Q-5 0 3 8A8 8 0 0 1 3-8" fill="#fffde6" />}
      </g>
      <path
        id={id + "spark"}
        d="M0-6 1-1 5 0 1 1 0 6-1 1-5 0-1-1Z"
        fill="#fffbe4"
        stroke="currentColor"
        strokeWidth=".6"
      />
    </defs>
  );
}

export function RelicCrest({ kind }: { kind: Relic }) {
  const id = "crest" + useId().replace(/[^a-z0-9]/gi, "");
  return (
    <svg width="64" height="64" viewBox="-19 -19 38 38" aria-hidden>
      <Enamel kind={kind} id={id} />
      <use href={"#" + id + "charm"} />
    </svg>
  );
}

export function RelicFrame({
  kind,
  color,
  size,
  active,
}: {
  kind: Relic;
  color: string;
  size: number;
  active: boolean;
}) {
  const id = "relic" + useId().replace(/[^a-z0-9]/gi, "");
  const metal = "url(#" + id + ")";
  const { crest, gem, count } = designs[kind];
  const small = size < 52;
  return (
    <svg
      aria-hidden
      className="relic-frame"
      data-relic={kind}
      data-live={active}
      viewBox="-50 -50 100 100"
      style={{ color }}
      fill="none"
    >
      <Enamel kind={kind} id={id} />
      <circle r="50" stroke="#210f30" strokeWidth="7" />
      <circle r="50" stroke={metal} strokeWidth="5.5" />
      <circle r="49.4" stroke="#39153e" strokeWidth="1.8" />
      <circle
        r="49.4"
        stroke={gem}
        strokeDasharray={count + " 7 1 3"}
        strokeWidth="1.35"
        className="relic-trace"
      />
      {[-1, 1].map((side) => (
        <g key={side} transform={"scale(" + side + " 1)"} strokeLinejoin="round">
          <g className="relic-crown">
            <path d={crest} stroke="#24152f" strokeWidth="2.4" />
            <path d={crest} fill={metal} stroke={gem} strokeWidth=".85" />
            <path
              d="M18-46Q36-48 44-22Q33-36 18-46Z"
              fill="currentColor"
              stroke="#fff5d9"
              strokeWidth=".65"
            />
          </g>
          <path
            d="M0 50 Q34 54 54 8 Q54 28 40 35 L48 33 Q33 53 0 54Z"
            stroke="#281330"
            strokeWidth="1.4"
            fill={metal}
          />
          {!small && (
            <>
              <path d="M1 48Q39 65 51 12M6 52Q36 63 48 31" stroke={gem} strokeWidth=".9" />
              <path
                d="M3 50Q24 45 35 32Q31 47 3 50Z"
                fill={metal}
                stroke="#411f45"
                strokeWidth=".7"
              />
              <use href={"#" + id + "charm"} transform="translate(50 3) scale(.5)" />
              <use href={"#" + id + "spark"} x="39" y="-38" className="relic-glint" />
              <use href={"#" + id + "spark"} x="31" y="42" className="relic-glint" />
            </>
          )}
        </g>
      ))}
      <path d="M-10-50 0-58 10-50 0-44Z" fill={metal} stroke="#36183d" />
      <use href={"#" + id + "spark"} y="-51" />
      <g transform="translate(0 49)">
        <use href={"#" + id + "charm"} className="relic-jewel" />
      </g>
    </svg>
  );
}

export function RelicBurst({ kind, lite }: { kind: Relic; lite: boolean }) {
  const id = "burst" + useId().replace(/[^a-z0-9]/gi, "");
  const count = lite ? Math.min(4, designs[kind].count) : designs[kind].count;
  return (
    <g className="relic-burst" data-relic={kind}>
      <Enamel kind={kind} id={id} />
      {Array.from({ length: count }, (_, i) => {
        const angle = (i * 360) / count;
        const radius = i % 2 ? 94 : 115;
        const upright = !["koi", "frost", "eclipse", "rose"].includes(kind);
        return (
          <g
            key={i}
            transform={
              "rotate(" +
              angle +
              ") translate(0 -" +
              radius +
              ") rotate(" +
              (upright ? -angle : 0) +
              ")"
            }
          >
            <g
              className="relic-flight"
              style={
                { "--delay": ((i * 53) % 160) + "ms", "--side": i % 2 ? -1 : 1 } as CSSProperties
              }
            >
              <use
                href={"#" + id + "charm"}
                transform={count <= 4 ? "scale(1.8)" : "scale(1.22)"}
              />
              {!lite && <use href={"#" + id + "spark"} x="21" y="-12" />}
            </g>
          </g>
        );
      })}
    </g>
  );
}
