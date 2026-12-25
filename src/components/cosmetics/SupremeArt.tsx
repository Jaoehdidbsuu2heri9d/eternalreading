import { useId, useState, type CSSProperties } from "react";
import { useVisibleAnim } from "@/lib/cosmetics";
import { usePerformance } from "@/components/PerformanceProvider";
import { isFilm, type House } from "@/lib/supreme";
import "./supreme.css";
import "./transcendent.css";
import "./domains.css";

const sides = [-1, 1];
const star = "M0-8 1.7-2 7 0 1.7 2 0 8-1.7 2-7 0-1.7-2Z";
const glyph = {
  rosal: "M9-18A20 20 0 1 0 18 10Q-12 14 9-18ZM10-10 13-4 19-2 13 0 10 6 8 0 2-2 8-4Z",
  glacio: "M0-21 14-1 0 21-14-1ZM0-12-6 0 0 12 6 0Z",
  fenix: "M0 20Q-21 13-13-9L-6 0 2-22 8-1 16-9Q20 10 0 20ZM0 14Q10 8 1-4Q-8 9 0 14Z",
  jubileu: "M0-20 3-5 13-13 5-3 20 0 5 3 13 13 3 5 0 20-3 5-13 13-5 3-20 0-5-3-13-13-3-5Z",
  umbra: "M-18-12-7-4 0-19 7-4 18-12 12 8 0 17-12 8ZM0-7-5 3 0 10 5 3Z",
  aureon:
    "M0-18 5-11 16-14 13-3 17 3 8 16 0 11-8 16-17 3-13-3-16-14-5-11ZM-11-6-2-2-5 2ZM11-6 2-2 5 2ZM-4 5H4L0 9Z",
  seraphine:
    "M0-16 4-3 0 14-4-3ZM5-4 18-13 14-3 8 0 14-1 10 5 4 7ZM-5-4-18-13-14-3-8 0-14-1-10 5-4 7Z",
  volta:
    "M-16-15-4-9 0-12 4-9 16-15 13-3 17 0 8 6 3 15-3 15-8 6-17 0-13-3ZM-11-4-2 0-5 3ZM11-4 2 0 5 3ZM-3 9H3L0 12Z",
  corvus: "M0 14-5 6-12 5-8 2-15 0-18-12-5-6 0-12 5-6 18-12 15 0 8 2 12 5 5 6ZM0-5-3 0 0 6 3 0Z",
  lyra: "M0-18 4-5 17 0 4 4 0 18-4 4-17 0-4-5ZM0-7-2 0 0 7 2 0ZM-15-14-9-11-11-8ZM15-14 9-11 11-8ZM15 14 9 11 11 8ZM-15 14-9 11-11 8Z",
  tora: "M-16 10-10-9-3-13-12 9ZM-8 17-1-10 7-17-3 12ZM3 14 10-9 17-11 8 9Z",
  ronin: "M-14-16 1-4 13-15 11-8 4 0 13 10 10 13 0 3-10 13-13 10-4 0-12-9Z",
  jade: "M-15-14-4-9 0-16 4-9 15-14 9-3 15 3 6 7 0 16-6 7-15 3-9-3ZM-9-3-2 0-4 3ZM9-3 2 0 4 3Z",
  chrono: "M-13-15H13V-11L4 0 13 11V15H-13V11L-4 0-13-11ZM-7-10H7L0-2Z",
  kitsune:
    "M0-2Q-13-19 0-17Q13-19 0-2Q10-19 16-6Q21 6 2 0Q20 5 10 14Q1 22 0 2Q-1 22-10 14Q-20 5-2 0Q-21 6-16-6Q-10-19 0-2Z",
  astral:
    "M-17-6Q-7-8 0 1Q7-8 17-6Q16 4 5 5L0 15-5 5Q-16 4-17-6ZM0-16 2-11 7-9 2-7 0-2-2-7-7-9-2-11Z",
  ignis: "M0-15 3-4 17-12 13-3 8 0 14 1 5 6 0 16-5 6-14 1-8 0-13-3-17-12-3-4Z",
  sol: "M-18-8-9 0-7-10 0-3 7-10 9 0 18-8 13 7H-13ZM-12 9H12L10 12H-10Z",
  lua: "M6-15A16 16 0 1 0 16 6A14 14 0 0 1 6-15ZM8-11 10-5 16-3 10-1 8 5 6-1 0-3 6-5Z",
  nox: "M-17-14-6-7 0-15 6-7 17-14 13-2 6 3 0 16-6 3-13-2ZM-9-5-6 0-2-1ZM9-5 6 0 2-1Z",
};
const crest = {
  rosal: "M0-51Q0-71 14-62Q26-66 24-50Q10-42 0-51Z",
  glacio: "M0-52 4-74 12-57 26-69 18-49Z",
  fenix: "M0-52Q20-56 21-72L25-53 36-60 28-44Z",
  jubileu: "M0-50 0-71 5-56 14-63 10-54 32-55 22-45Z",
  sol: "M0-48 0-64 10-50 18-58 20-46 33-54 32-39 48-45 40-31 52-31 43-21Q29-47 0-48Z",
  lua: "M0-50C24-52 41-75 26-42Q51-57 42-29Q61-37 49-9Q45-41 0-50Z",
  nox: "M0-49 19-56 14-48Q35-46 40-66L44-44 59-49 46-25 56-31 49-9 35-33 14-44Z",
};
const wing = {
  rosal: "M0 52Q36 23 65 0Q50 47 0 52Z",
  glacio: "M0 52 48 16 67-15 54 34 63 28 42 50Z",
  fenix: "M0 52Q39 32 68-26L59 19 70 7Q49 54 0 52Z",
  jubileu: "M0 52Q46 50 65-12Q65 26 39 43L47 42Q16 65 0 52Z",
  sol: "M5 51Q36 49 54 6Q56 23 47 30L55 26Q48 43 33 45L40 47Q25 55 5 54Z",
  lua: "M1 52C17 70 60 32 51 12C52 39 28 52 1 52ZM13 49Q40 32 48 12Q41 47 13 49Z",
  nox: "M4 51 38 49 31 44 55 37 42 33 62 4 47 14 35 34Z",
};

function Metal({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={id} x1=".15" y1="0" x2=".62" y2="1">
        <stop stopColor="#fffce8" />
        <stop offset=".21" stopColor="currentColor" />
        <stop offset=".34" stopColor="#fffee4" />
        <stop offset=".43" stopColor="currentColor" />
        <stop offset=".58" stopColor="#452846" />
        <stop offset=".79" stopColor="currentColor" />
        <stop offset=".92" stopColor="#fff9df" />
        <stop offset="1" stopColor="currentColor" />
      </linearGradient>
    </defs>
  );
}
export function SupremeFrame({
  house,
  color,
  active,
  small = false,
}: {
  house: House;
  color: string;
  active: boolean;
  small?: boolean;
}) {
  const [failed, setFailed] = useState<House | null>(null);
  if (failed === house)
    return <EnamelFrame house={house} small={small} color={color} active={active} />;
  const src =
    "/collections/supreme/" + house + (house === "jubileu" ? "-frame.svg" : "-frame.webp");
  return (
    <span
      aria-hidden
      className="supreme-frame supreme-jewel"
      data-film={isFilm(house) || undefined}
      data-house={house}
      data-running={active}
      data-small={small}
      style={{ color, "--metal-mask": "url(" + src + ")" } as CSSProperties}
    >
      <img
        src={src}
        width="480"
        height="480"
        alt=""
        draggable={false}
        onError={() => setFailed(house)}
      />
      {active && <span className="supreme-polish" />}
      {!small && isFilm(house) && (
        <svg viewBox="-100 -100 200 200" fill="none">
          <g className="film-satellites">
            {sides.map((side) => (
              <g key={side} transform={"scale(" + side + ") translate(56 0)"}>
                <path d="M-15-56Q-3-42 0 0Q-8-43-15-56Z" fill="currentColor" />
                <path d={glyph[house]} fill="#fffbe5" transform="scale(.38)" fillRule="evenodd" />
              </g>
            ))}
          </g>
        </svg>
      )}
      {!small && (
        <svg viewBox="-100 -100 200 200" fill="none">
          <g className="supreme-orbit">
            <circle
              r="51"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeDasharray="1 26 9 67"
              strokeLinecap="round"
            />
            <circle
              r="52"
              stroke="white"
              strokeWidth=".9"
              strokeDasharray="13 150"
              strokeLinecap="round"
            />
          </g>
          <g fill="#fffbed">
            {(house === "sol" || house === "fenix"
              ? [
                  [0, -70],
                  [-69, -52],
                  [66, 29],
                  [-38, 66],
                  [0, 88],
                ]
              : house === "lua" || house === "rosal"
                ? [
                    [6, -83],
                    [-57, -51],
                    [67, -28],
                    [-43, 68],
                    [0, 87],
                  ]
                : [
                    [0, -64],
                    [-54, -73],
                    [69, 31],
                    [-59, 51],
                    [0, 63],
                  ]
            ).map(([x, y], i) => (
              <g key={i} transform={"translate(" + x + " " + y + ")"}>
                <path
                  className="supreme-flare"
                  d={star}
                  style={{ animationDelay: -i * 0.63 + "s" }}
                />
              </g>
            ))}
          </g>
        </svg>
      )}
    </span>
  );
}

// Keep the vector enamel as a local fallback if the artwork fails to load.
function EnamelFrame({
  house,
  color,
  active,
  small,
}: {
  house: House;
  color: string;
  active: boolean;
  small: boolean;
}) {
  const id = "crest" + useId().replace(/[^a-z0-9]/gi, "");
  const metal = "url(#" + id + ")";
  return (
    <svg
      viewBox="-50 -50 100 100"
      fill="none"
      aria-hidden="true"
      style={{ color }}
      className="supreme-frame"
      data-house={house}
      data-running={active}
    >
      <Metal id={id} />
      <circle r="50" stroke="#1a1023" strokeWidth="8" />
      <circle r="50" stroke={metal} strokeWidth="6" />
      <circle r="50" stroke="#291631" strokeWidth="2.4" />
      <circle
        r="50"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeDasharray={
          house === "sol" || house === "fenix"
            ? "12 3 1 2"
            : house === "lua" || house === "rosal"
              ? "1 4"
              : "6 12"
        }
        className="supreme-orbit"
      />
      {sides.map((s) => (
        <g key={s} transform={"scale(" + s + " 1)"} strokeLinejoin="round">
          <path
            d={crest[isFilm(house) ? "sol" : house]}
            fill={metal}
            stroke="#27132e"
            strokeWidth="1.5"
          />
          <path
            d={wing[isFilm(house) ? "sol" : house]}
            fill={metal}
            stroke="#231b36"
            strokeWidth="1"
          />
          <path
            d="M12-47Q45-46 48-10Q37-39 12-47ZM6 50Q34 38 44 25Q38 46 6 50Z"
            fill={metal}
            stroke="currentColor"
            strokeWidth=".9"
          />
          {!small && (
            <>
              <path
                d="M0 54 Q38 62 54 6 M0-51 Q45-56 51-7"
                stroke="currentColor"
                strokeWidth=".8"
              />
              <path d="M49-13 56 0 49 12 44 0Z" fill={metal} stroke="#211829" />
              <path d="M49-6 52 0 49 6 47 0Z" fill="white" />
              <g transform="translate(37 -39) scale(.8)">
                <path className="supreme-flare" d={star} fill="white" />
              </g>
            </>
          )}
        </g>
      ))}
      <path d="M-17-49 0-57 17-49 0-42Z" fill={metal} stroke="#1b0b2b" />
      <path
        d={glyph[house]}
        transform="translate(0 -51) scale(.8)"
        fillRule="evenodd"
        fill={metal}
        stroke="#26112e"
        strokeWidth="2.7"
        paintOrder="stroke"
      />
      <path d="M-17 49 0 42 17 49 0 63Z" stroke="#291731" fill={metal} />
      <path d="M-8 49 0 45 8 49 0 59Z" fill="currentColor" stroke="#35102d" strokeWidth="1.7" />
      <path d="M-7 49 0 45 1 52Z" fill="#fffbe1" />
      <g transform="translate(0 50)">
        <path className="supreme-flare" d={star} fill="#fffced" />
      </g>
    </svg>
  );
}

export function SupremeOpening({
  house,
  paint,
  lite,
}: {
  house: House;
  paint: string;
  lite: boolean;
}) {
  const count = lite ? 8 : 16;
  if (house === "jubileu")
    return (
      <g className="supreme-opening" data-house={house} fill={paint}>
        <g className="jubilee-burst">
          {[77, 105, 148].map((r, i) => (
            <circle
              key={r}
              r={r}
              stroke={paint}
              strokeDasharray={i === 1 ? "2 5" : "63 19"}
              fill="none"
              strokeWidth={i === 1 ? 4 : 1}
            />
          ))}
          {Array.from({ length: count }, (_, i) => (
            <g key={i} transform={`rotate(${(360 * i) / count})`}>
              <path d="M0-82 -2-108 0-178 2-108Z" opacity=".65" />
              <path
                d={glyph.jubileu}
                transform={`translate(0 ${i % 2 ? -130 : -172}) scale(.65)`}
                fill="#ecffff"
              />
            </g>
          ))}
        </g>
        <g className="jubilee-mark">
          <circle cy="-109" r="31" fill="#090c23" stroke="#fbe9b4" strokeWidth="2" />
          <image href="/favicon.png" x="-26" y="-135" width="52" height="52" />
          <text
            y="118"
            textAnchor="middle"
            fontFamily="serif"
            fontSize="19"
            fontWeight="bold"
            fill="#ffefbc"
            stroke="#070521"
            strokeWidth="4"
            paintOrder="stroke"
          >
            3 ANOS · CLUBE ETERNO
          </text>
        </g>
      </g>
    );
  return (
    <g
      className="supreme-opening"
      data-house={house}
      fill={paint}
      stroke="#fff6ed"
      strokeWidth=".7"
    >
      {!lite &&
        sides.map((side) => (
          <g key={side} transform={"scale(" + side + " 1)"}>
            {house === "sol" || house === "fenix" ? (
              <g transform="translate(63 -10)">
                {Array.from({ length: 9 }, (_, i) => (
                  <g key={i} transform={"rotate(" + i * 8 + ") scale(" + (1 - i * 0.068) + ")"}>
                    <g className="royal-plume" style={{ animationDelay: i * 35 + "ms" }}>
                      <path
                        d="M0 8 Q5-54 55-77 Q102-98 139-149 Q138-77 70-44 L83-44 Q62-20 19-14Z"
                        stroke="#ffdd81"
                        strokeWidth="1.5"
                      />
                      <path
                        d="M6 0 Q24-43 77-70 Q103-85 119-110 Q92-65 47-46Z"
                        fill="#fffae5"
                        stroke="none"
                      />
                    </g>
                  </g>
                ))}
              </g>
            ) : house === "lua" || house === "rosal" ? (
              <g className="royal-flight">
                {Array.from({ length: 5 }, (_, i) => (
                  <g
                    key={i}
                    transform={
                      "rotate(" +
                      (i * 33 - 74) +
                      ") translate(" +
                      (113 + (i % 2) * 32) +
                      " 0) scale(" +
                      (i % 2 ? 0.62 : 1) +
                      ")"
                    }
                  >
                    <g className="royal-moth" style={{ animationDelay: i * 55 + "ms" }}>
                      <path
                        d="M0 1Q-27-8-20-25Q-5-22 0-5Q7-23 22-25Q26-7 0 1M0 1Q-25-4-12 16Q-4 15 0 4Q10 25 16 10Q18-3 0 1"
                        fill="#75edff"
                      />
                      <path d="M-16-19 0 0 17-18 M0-5V9" fill="none" strokeWidth="2" />
                    </g>
                  </g>
                ))}
              </g>
            ) : (
              <g className="royal-crack" fill="none" strokeLinecap="round">
                <path
                  strokeWidth="3"
                  d="M25-69 53-108 54-89 114-136 104-121 193-166M61 34 107 87 103 65 141 113 137 97 194 165"
                />
                <path
                  strokeWidth="1.5"
                  d="M111-132 147-136 172-154M140 109 160 140 172 141 199 194"
                />
              </g>
            )}
          </g>
        ))}
      {(house === "sol" || house === "fenix") && (
        <g className="supreme-sun">
          {Array.from({ length: count }, (_, i) => (
            <g key={i} transform={"rotate(" + (360 * i) / count + ")"}>
              <path d={i % 2 ? "M-6-78 0-120 6-78 0-90Z" : "M-8-80 0-167 8-80 0-104Z"} />
              <path d={star} transform="translate(0 -125)" />
            </g>
          ))}
        </g>
      )}
      {(house === "lua" || house === "rosal") && (
        <g className="supreme-tide">
          {sides.map((s) => (
            <g key={s} transform={"scale(" + s + " 1)"}>
              <path d="M26-99C176-87 162 95 28 99C137 68 134-70 26-99Z" />
              <ellipse
                cx="0"
                cy="0"
                rx="155"
                ry="75"
                transform="rotate(25)"
                fill="none"
                stroke={paint}
                strokeWidth="1.6"
              />
              <path d={star} transform="translate(126 72) scale(2.4)" />
            </g>
          ))}
        </g>
      )}
      {(house === "nox" || house === "glacio") &&
        sides.map((s) => (
          <g key={s} transform={"scale(" + s + " 1)"}>
            <g className="supreme-rift">
              <path d="M54-46 105-105 182-118 137-68 162-75 115-22 143-34 99 14 82 43Q111-57 54-46Z" />
              <path d="M59-44 155-103 102-41 134-60 92-9 103-57Z" fill="#310e30" />
              <path d="M63 33 149-15 109 30 137 24 76 81 98 43 64 59Z" />
            </g>
          </g>
        ))}
      <g transform="translate(0 -113) scale(1.5)">
        <path
          d={glyph[house]}
          fillRule="evenodd"
          strokeWidth="2"
          stroke="#26122e"
          paintOrder="stroke"
        />
      </g>
    </g>
  );
}
export function SupremePoster({ house }: { house: House }) {
  const { mode, ready, reducedMotion, frameMotion } = usePerformance();
  const { ref, pausedClass } = useVisibleAnim<HTMLDivElement>();
  const active = ready && mode !== "light" && !reducedMotion && frameMotion !== "off";
  return (
    <div
      ref={ref}
      aria-hidden
      className={"supreme-poster " + pausedClass}
      data-film={isFilm(house) || undefined}
      data-house={house}
      data-running={active}
    >
      <svg viewBox="-100 -100 200 200" fill="none">
        <circle r="85" stroke="currentColor" strokeDasharray="1 6" strokeWidth="5" />
        <circle r="78" stroke="currentColor" />
        {Array.from({ length: 8 }, (_, i) => (
          <path
            key={i}
            d={star}
            fill="white"
            transform={"rotate(" + i * 45 + ") translate(0 -78)"}
          />
        ))}
      </svg>
      <span>
        <SupremeFrame house={house} color="var(--royal)" active={active} />
      </span>
    </div>
  );
}

export function SupremeAtmosphere({
  house,
  active,
  compact = false,
}: {
  house: House;
  active: boolean;
  compact?: boolean;
}) {
  return (
    <span
      className="supreme-atmosphere"
      data-film={isFilm(house) || undefined}
      data-house={house}
      data-running={active}
      aria-hidden
    >
      <span className="royal-landscape" />
      {house === "jubileu" && compact && <img className="jubilee-logo" src="/favicon.png" alt="" />}
      <span className="royal-radiance" />
      {active &&
        Array.from({ length: compact ? 6 : 12 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 37 + 8) % 99) + "%",
              top: ((i * 43 + 16) % 91) + "%",
              animationDelay: -i * 1.7 + "s",
              animationDuration: 4 + (i % 4) + "s",
              width: 6 + (i % 3) * 3 + "px",
            }}
          />
        ))}
    </span>
  );
}

export function SupremeInsignia({ house }: { house: House }) {
  return (
    <svg className="supreme-insignia" viewBox="-32 -32 64 64" fill="none" aria-hidden>
      <path d="M-28 0 0-28 28 0 0 28Z" fill="var(--ink)" stroke="currentColor" strokeWidth="2" />
      <path d={glyph[house]} fill="currentColor" fillRule="evenodd" />
      <path d="M-30 0 -8 26M30 0 8 26" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
