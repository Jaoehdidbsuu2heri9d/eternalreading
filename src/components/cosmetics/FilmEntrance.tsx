import { useId, type CSSProperties } from "react";
import { isGold, type Film } from "@/lib/supreme";
import type { ImpactOrigin } from "./ProfileImpact";
import "./transcendent.css";

const sides = [-1, 1];
const fan = Array.from({ length: 8 }, (_, i) => i);
const trail = "M-196 58C-127 76-123-67-2-55S131 54 62 82S-75 40-51-8S51-32 135-108";

// Separate foreground choreography, drawn around (0,0) in the cut-in.
function Action({ film, paint, lite }: { film: Film; paint: string; lite: boolean }) {
  if (isGold(film)) return null; // Full-screen choreography lives in GoldCinema.
  switch (film) {
    case "umbra":
      return (
        <g fill="#0c041a" stroke="#c895ff">
          {[-2, -1, 0, 1, 2].map((n) => (
            <g
              key={n}
              transform={`translate(${n * 53} ${Math.abs(n) * 13}) scale(${1.2 - Math.abs(n) * 0.17})`}
            >
              <g className="umbra-legion" style={{ animationDelay: Math.abs(n) * 120 + "ms" }}>
                <path d="M-39 82L-32 15L-13 4L-23 -43L-6 -28L0 -41L6 -28L23 -43L13 4L32 15L39 82Z" />
                <path d="M-35 4L0 25L35 4L27 36L0 45L-27 36Z" />
                <path
                  fill="white"
                  d="M-13 -14L-2 -10L-4 -6ZM13 -14L2 -10L4 -6ZM0 15L3 50L13 53L3 55L0 70L-3 55L-13 53L-3 50Z"
                />
              </g>
            </g>
          ))}
        </g>
      );
    case "volta":
      return (
        <>
          {sides.map((side) => (
            <g key={side} transform={"scale(" + side + " 1)"} fill="none" stroke={paint}>
              <path
                className="domain-lightning"
                pathLength="100"
                strokeWidth="4"
                d="M-186-82L-105-26-124-25-42 5-76 19 14 63"
              />
              <path
                className="domain-lightning"
                pathLength="100"
                strokeWidth="2"
                d="M-127 88L-89 28-87 53-28-44-29-23-14-84"
              />
            </g>
          ))}
          <g className="domain-visor">
            <path
              d="M-103-28L-46-14-8 19-58 11-49 21-86 5Z M103-28L46-14 8 19 58 11 49 21 86 5Z"
              fill="#031620"
              stroke={paint}
              strokeWidth="2"
            />
            {sides.map((side) => (
              <g key={side} transform={"scale(" + side + " 1)"}>
                <path d="M-79-10L-50-4-22 13-60 6Z" fill={paint} />
                <path d="M-55-6L-46-2-48 9Z" fill="#070617" />
              </g>
            ))}
          </g>
        </>
      );
    case "corvus":
      return (
        <>
          <g className="domain-window" fill="none" stroke={paint} strokeWidth="1.5">
            <circle r="75" fill="#650a2eaa" />
            <circle r="68" />
            <circle r="22" />
            {fan.map((i) => (
              <path
                key={i}
                transform={"rotate(" + i * 45 + ")"}
                d="M0-21Q-37-39 0-68Q37-39 0-21ZM0-29L-8-45 0-62 8-45Z"
              />
            ))}
          </g>
          {fan.slice(0, lite ? 3 : 7).map((i) => (
            <g
              key={i}
              transform={
                "translate(" +
                (i * 38 - 110) +
                " " +
                ((i % 3) * 29 - 25) +
                ") scale(" +
                (i % 2 ? 0.62 : 1) +
                ")"
              }
            >
              <g className="domain-raven" style={{ animationDelay: i * 0.085 + "s" }}>
                {sides.map((side) => (
                  <g key={side} transform={"scale(" + side + " 1)"}>
                    <path
                      className="domain-wing"
                      fill="#110916"
                      stroke="#ff83a6"
                      d="M0 2Q9-19 19-17L41-24 30-14 39-17 26-7 31-6 15-4 8 3 0 7Z"
                    />
                  </g>
                ))}
                <path d="M-4-3L1-9 5-6 11-5 5-3 3 6 7 15-7 14Z" fill="#100912" />
              </g>
            </g>
          ))}
        </>
      );
    case "lyra":
      return (
        <>
          <g className="domain-arc" fill="none" stroke={paint}>
            <circle r="72" strokeWidth="2" strokeDasharray="33 4 1 3" />
            <path d="M0-69 41 56-67-21H67L-41 56Z" />
            {fan.map((i) => (
              <path
                key={i}
                transform={"rotate(" + i * 45 + ") translate(0 -75)"}
                fill={paint}
                d="M0-12L3-3 10 0 3 3 0 12-3 3-10 0-3-3Z"
              />
            ))}
          </g>
          <g transform="rotate(-13)">
            <g className="domain-arrow" fill={paint} stroke="white">
              <path d="M-141 0L5-3-6-12 42 0-6 12 5 3Z" />
              <path d="M-125-15L-161-17-133 0-161 17-125 15-102 0Z" />
            </g>
          </g>
        </>
      );
    case "tora":
      return (
        <>
          {[-1, 0, 1].map((i) => (
            <g key={i} transform={"translate(" + i * 48 + " 0) rotate(26)"}>
              <g className="domain-claw" style={{ animationDelay: (i + 1) * 0.128 + "s" }}>
                <path d="M18-110Q-27 0-12 126Q-9 26 26-58L13-40Z" fill="#fa4514" stroke="#ffbe58" />
                <path d="M19-110Q-20-16-12 112Q-1 12 14-47L9-42Z" fill="#fffaab" />
              </g>
            </g>
          ))}
          {!lite &&
            fan.map((i) => (
              <g key={i} transform={"rotate(" + i * 45 + ")"}>
                <path
                  className="domain-ember"
                  d="M-6-30L0-67 4-40 3-10Z"
                  fill={paint}
                  style={{ animationDelay: 0.35 + i * 0.056 + "s" }}
                />
              </g>
            ))}
        </>
      );
    case "ronin":
      return (
        <>
          <circle r="78" fill="#ab071c" opacity=".6" stroke="#ff9178" />
          <path fill="#120919" d="M-107 42Q-58 32-52 37L-17 15 7 31 46 4 121 42V92H-107Z" />
          {sides.map((side) => (
            <g key={side} transform={"scale(" + side + " 1)"}>
              <g className="film-cut" style={{ animationDelay: side === 1 ? ".24s" : ".54s" }}>
                <path d="M-260 149Q-54 53 244-144L-205 143Z" fill="currentColor" />
                <path d="M-260 149L244-144L-70 51Z" fill="white" />
                <path d="M-186 137L139-65M-97 39L165-113" stroke="#ffd8aa" strokeWidth="1.3" />
              </g>
            </g>
          ))}
        </>
      );
    case "jade":
      return (
        <>
          <g fill="none" strokeLinecap="round">
            {[17, 11, 4].map((w, i) => (
              <path
                key={w}
                strokeDasharray="100"
                strokeDashoffset="100"
                d={trail}
                pathLength="100"
                strokeWidth={w}
                stroke={["#07373a", paint, "#e3ffd2"][i]}
              >
                <animate
                  attributeName="stroke-dashoffset"
                  from="100"
                  to="0"
                  begin=".1s"
                  dur="1.53s"
                  fill="freeze"
                />
              </path>
            ))}
          </g>
          <g fill={paint}>
            <animateMotion path={trail} begin=".1s" dur="1.53s" rotate="auto" fill="freeze" />
            <path
              d="M-16 0L-45-28-12-16-26-37-4-19-6-49 7-12 19-4 36 1 33 8 16 7 27 14 5 14-18 34-9 16-38 28Z"
              stroke="#052f3a"
              strokeWidth="2"
            />
            <path d="M-5-8L12-3 2 1Z" fill="#113843" />
            <path
              d="M29 6Q48 1 26-19T-38-46M29 6Q58 17 12 22T-25 59"
              stroke="#fff1a1"
              fill="none"
              strokeWidth="1.6"
            />
          </g>
        </>
      );
    case "chrono":
      return (
        <>
          <circle r="80" fill="#1e0c04bb" stroke={paint} strokeWidth="3" />
          <g className="film-clock" fill="none" stroke={paint}>
            <circle r="92" strokeDasharray="10 6" strokeWidth="13" />
            <circle r="72" pathLength="60" strokeDasharray=".25 .75" strokeWidth="8" />
            <circle r="60" pathLength="12" strokeDasharray=".1 .9" strokeWidth="16" />
            <path d="M0 0L-5-12 0-72 5-12ZM0 0L12-5 43 0 12 5Z" fill={paint} />
          </g>
          <circle r="7" fill="white" />
          {!lite &&
            sides.map((s) => (
              <g key={s} transform={"translate(" + s * 109 + " " + s * 77 + ")"}>
                <g
                  className="film-clock"
                  style={{ animationDirection: "reverse" }}
                  stroke={paint}
                  fill="none"
                >
                  <circle r="33" strokeWidth="12" strokeDasharray="10 7" />
                  <circle r="24" strokeWidth="5" />
                  <path d="M0-22V22M-22 0H22" strokeWidth="5" />
                </g>
              </g>
            ))}
        </>
      );
    case "kitsune":
      return (
        <>
          <circle r="71" fill="#ffd0e9" opacity=".58" />
          {[0, 1, 2].map((i) => (
            <g key={i} className="film-gate" style={{ animationDelay: i * 0.24 + "s" }}>
              <path
                d="M-67 90L-61-52H-47L-50 90ZM67 90L61-52H47L50 90ZM-87-69Q0-52 87-69L82-53Q0-38-82-53ZM-78-27H78V-18H-78Z"
                fill="#a0113e"
                stroke="#ffc9e5"
                strokeWidth="2"
              />
              <path d="M-7-52H7V-23H-7Z" fill="#ffcc73" />
            </g>
          ))}
          {fan.slice(0, lite ? 3 : 8).map((i) => (
            <g key={i} transform={"translate(" + (i * 39 - 128) + " " + ((i % 3) * 42 - 75) + ")"}>
              <path
                className="film-petal"
                d="M0 12Q-18-3-5-12L0-8 5-12Q17 2 0 12Z"
                fill={paint}
                style={{ animationDelay: i * 0.1 + "s" }}
              />
            </g>
          ))}
        </>
      );
    case "astral":
      return (
        <>
          <g className="film-dive" stroke="#bdffff" strokeWidth="1">
            <path
              d="M76 1Q97-28 126-13L95 6Q107 40 86 47Q77 15 63 12Z"
              fill={paint}
              className="film-fluke"
            />
            <path
              d="M-122-8Q-78-44-22-26Q2-42 14-33L9-18Q35-3 83 1L80 11Q37 3 4 19Q-86 60-122-8Z"
              fill="#14348b"
            />
            <path d="M-120-6Q-64 28 8 13Q-73 58-120-6Z" fill={paint} />
            <path d="M-51 5Q-16 9 6 55Q-22 51-51 5Z" fill="#296fbe" />
            <circle cx="-80" cy="-5" r="3" fill="white" />
            <path d="M-66-16L-26-4 6-12 41 1" fill="none" />
            <path
              d="M-66-16L-26-4 6-12 41 1"
              strokeWidth="6"
              strokeDasharray="1 18"
              strokeLinecap="round"
            />
          </g>
          {sides.map((s) => (
            <path
              key={s}
              className="film-wave"
              transform={"scale(" + s + " 1)"}
              d="M-180 54Q-139 6-75 46T40 48T170 35"
              fill="none"
              stroke={paint}
              strokeWidth="3"
              pathLength="100"
            />
          ))}
        </>
      );
    case "ignis":
      return (
        <>
          {sides.map((s) => (
            <g key={s} transform={"scale(" + s + " 1)"}>
              {fan.slice(0, lite ? 4 : 8).map((i) => (
                <g
                  key={i}
                  transform={
                    "rotate(" + (i * (lite ? 27 : 13) - 23) + ") scale(" + (1 - i * 0.055) + ")"
                  }
                >
                  <g className="film-feather" style={{ animationDelay: i * 0.075 + "s" }}>
                    <path
                      d="M0 0C40-18 69-14 132-73Q126-32 86-20L112-26Q86 4 0 0Z"
                      fill={i % 2 ? paint : "#fc531e"}
                      stroke="#ffdc79"
                    />
                    <path d="M4-1Q74-4 118-54Q94-17 4-1Z" fill="#fff4bb" />
                  </g>
                </g>
              ))}
            </g>
          ))}
          <path d="M0-50Q2-31 17-35L5-24 12-3 0 63-12-3-6-25Z" fill={paint} stroke="#fff9e2" />
        </>
      );
  }
}

export function FilmEntrance({
  film,
  origin,
  lite,
}: {
  film: Film;
  origin: ImpactOrigin;
  lite: boolean;
}) {
  const id = "cinema" + useId().replace(/[^a-z0-9]/gi, "");
  return (
    <div
      aria-hidden="true"
      className="ceremony-entrance film-entry"
      data-house={film}
      data-arrival={film}
      data-lite={lite}
      style={
        {
          "--entry-x": origin.x + "px",
          "--entry-y": origin.y + "px",
          "--portrait": origin.size + "px",
        } as CSSProperties
      }
    >
      <div className="film-panel">
        <div className="film-scene" />
        <svg className="film-action" viewBox="-150 -95 300 190">
          <defs>
            <linearGradient id={id} x2=".4" y2="1">
              <stop stopColor="#fff" />
              <stop offset=".44" stopColor="currentColor" />
              <stop offset=".76" stopColor="#fffad7" />
              <stop offset="1" stopColor="var(--sky)" />
            </linearGradient>
          </defs>
          <Action film={film} lite={lite} paint={"url(#" + id + ")"} />
        </svg>
        <div className="film-streak" />
      </div>
      <div className="film-seal">
        <svg viewBox="-100 -100 200 200" fill="none" stroke="currentColor">
          <circle r="73" strokeWidth="2" />
          <circle r="80" pathLength="24" strokeDasharray=".72 .28" strokeWidth="4" />
          {Array.from({ length: lite ? 8 : 16 }, (_, i) => (
            <g key={i} transform={"rotate(" + i * (lite ? 45 : 22.5) + ")"}>
              <path
                className="film-spark"
                d="M0-66L-3-85 0-119 3-85Z"
                fill={i % 2 ? "currentColor" : "white"}
                style={{ animationDelay: 1.36 + (i % 4) * 0.065 + "s" }}
              />
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
