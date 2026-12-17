import { evolves } from "@/lib/frame-style";
import "./guardians.css";

// Each work has a stable constellation and engraved pattern derived from its UUID.
function constellation(slug: string) {
  let seed = 7;
  for (const c of slug) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
  return seed;
}

function Dragon({ metal }: { metal: string }) {
  return (
    <g stroke="#231b37" strokeWidth=".8" fill={metal}>
      <path d="M48 9C31 5 30 24 18 22Q4 22 7 40Q4 49 9 55Q4 49 4 38C2 12 18 24 21 15Q28 1 44 3Z" />
      <path d="M42 6Q30 6 25 16Q22 21 14 21Q6 22 7 32" stroke="#fff7d6" fill="none" />
      {[0, 1, 2, 3, 4, 5, 6].map((n) => (
        <path
          key={n}
          transform={"rotate(" + -8 * n + " 50 50)"}
          d="M42 5 38 0 46 4 49 8Z"
          fill={n % 2 ? "currentColor" : "#fdde8e"}
        />
      ))}
      <path
        className="guardian-fin"
        d="M43 5Q34-6 23 2L32 3 24 7 37 6 32 10 46 8Z"
        fill="currentColor"
      />
      <path d="M49 5 36-5 45-1 45-5 54 4M48 8 38 13 52 11Z" fill="#ffdf92" />
      <path d="M41 3Q49-2 55 4L65 6 62 10 53 10 49 12 37 8 45 7Z" />
      <path d="M46 3 55 5 52 7 49 6Z" fill="#fff" />
      <circle cx="52" cy="5" r="1.3" fill="#321135" />
      <path
        d="M61 7Q76-3 81 13Q84 20 89 17M62 9Q70 14 76 12"
        fill="none"
        stroke="#ffe0a1"
        strokeWidth="1.1"
      />
    </g>
  );
}
function Bird({ metal }: { metal: string }) {
  return (
    <g stroke="#641f40" strokeWidth=".7" fill={metal}>
      <path d="M54 8Q38 14 28 19Q10 23 11 39Q0 26 28 12L15 12Q26 4 43 6Z" />
      <path d="M50 6Q35 1 18 19L25 16Q10 23 9 33" stroke="#ffecc0" fill="none" />
      <path
        className="guardian-fin"
        d="M47 5Q42-4 18-3L31 1 21 3 34 5 28 8Q42 10 47 5Z"
        fill="#ffcf74"
      />
      <path d="M44 6Q54-3 61 5L68 7 60 9Q54 15 37 10Z" />
      <path d="M55 3 47-4 49 2 40 0 49 6Z" fill="#ffe9a2" />
      <circle cx="57" cy="5" r="1.4" fill="#fcf2cb" />
    </g>
  );
}
function Carp({ metal }: { metal: string }) {
  return (
    <g fill={metal} stroke="#182548" strokeWidth=".8">
      <path className="guardian-fin" d="M37 8Q28 1 17 8Q25 9 28 13Q19 14 15 23Q30 21 37 8Z" />
      <path d="M51 7Q49 18 37 17L44 9M54 4Q50-5 37-4L43 4" fill="#f5eedb" />
      <path d="M33 10Q45-3 59 1Q69 4 63 9Q59 14 48 10Q43 8 33 10Z" />
      <path d="M41 6Q49 0 52 4L48 9ZM54 2Q59 0 62 5L57 6Z" fill="#ff7042" stroke="none" />
      <path d="M44 5Q47 6 44 9M50 3Q54 5 51 9M56 2Q58 5 55 10" fill="none" stroke="#fff5de" />
      <circle cx="61" cy="7" r="1.2" fill="#151d39" />
      <path d="M65 6Q70 6 72 11M64 8Q67 13 73 14" fill="none" stroke="#fff2c5" />
    </g>
  );
}
export function FrameGuardian({
  slug,
  stage = 0,
  metal,
  animated,
}: {
  slug?: string | null | undefined;
  stage?: number | undefined;
  metal: string;
  animated: boolean;
}) {
  const work = slug?.startsWith("obra-");
  const seed = constellation(slug ?? "");
  const motif = slug?.slice(5, 7);
  const kind = work
    ? motif === "d-"
      ? "dragon"
      : motif === "f-"
        ? "bird"
        : motif === "k-"
          ? "carp"
          : ["dragon", "bird", "carp"][seed % 3]
    : slug === "ascensao-dragon" || slug?.includes("celestial-dragon")
      ? "dragon"
      : slug === "ascensao-phoenix" || slug?.includes("eternal-phoenix")
        ? "bird"
        : slug === "celeste-carpa"
          ? "carp"
          : null;
  if (!kind) return null;
  const level = evolves(slug) ? Math.max(0, Math.min(4, stage)) : 3;
  const count = work ? 5 + (seed % 6) : level * 2;
  return (
    <g data-guardian={kind} data-stage={level} data-travel={animated}>
      {Array.from({ length: count }, (_, i) => {
        const long = work ? ((seed >>> (i * 3)) & 1) === 1 : level === 4;
        return (
          <g
            key={i}
            transform={"rotate(" + ((i * 360) / count + (work ? seed % 360 : 0)) + " 50 50)"}
          >
            <path
              d={long ? "M46 10 50 0 54 10 50 13Z" : "M47 11 50 5 53 11 50 14Z"}
              fill={metal}
              stroke="#fff2c3"
              strokeWidth=".65"
            />
            <path d="M50 7 51.5 10 50 12 48.5 10Z" fill="currentColor" />
          </g>
        );
      })}
      {work &&
        [-1, 1].map((side) => (
          <g
            key={side}
            transform={"translate(50 50) scale(" + side + " 1) rotate(" + ((seed % 19) - 9) + ")"}
          >
            {kind === "dragon" ? (
              <g transform="translate(36 20) rotate(-20)">
                <path
                  d="M0-23L3-14V9L7 12H2V18H-2V12H-7L-3 9V-14Z"
                  stroke="#251837"
                  strokeWidth=".8"
                  fill={metal}
                />
                <path d="M0-22V9H-3V-13Z" fill="#ffeede" />
              </g>
            ) : kind === "bird" ? (
              <g transform="translate(36 22)">
                {Array.from({ length: 5 }, (_, n) => (
                  <path
                    key={n}
                    transform={"rotate(" + 72 * n + ")"}
                    d="M0 1Q-8-6-2-10L0-8 2-10Q8-6 0 1"
                    stroke="#fff1d3"
                    strokeWidth=".7"
                    fill={metal}
                  />
                ))}
                <circle r="2.5" fill="#ffdfa3" />
              </g>
            ) : (
              <path
                d="M46-7Q47 23 14 47Q29 44 34 37C35 55 58 29 39 31Q51 17 46-7"
                stroke="#ddffff"
                fill={metal}
                strokeWidth="1"
              />
            )}
          </g>
        ))}
      {level >= 3 && (
        <circle
          cx="50"
          cy="50"
          r="44"
          stroke="#ffdfa2"
          strokeWidth=".6"
          strokeDasharray={work ? String(2 + (seed % 9)) + " 3" : "17 3"}
        />
      )}
      {level === 4 && (
        <g fill={metal} stroke="#ffe4a3" strokeWidth=".75">
          <path d="M31 88Q17 83 13 72L19 90 24 88 30 97 33 92 50 100 67 92 70 97 76 88 81 90 87 72Q83 83 69 88L50 93Z" />
          <path d="M44 92 50 86 56 92 50 99Z" fill="#fff4c6" />
        </g>
      )}
      <g className="guardian-track">
        {level === 0 ? (
          <g className="guardian-egg" fill={metal} stroke="#ffefbf">
            <path d="M50-2C55-2 62 15 50 15C38 15 45-2 50-2Z" />
            <path d="M44 7 48 10 52 5 56 8" fill="none" />
            <circle cx="49" cy="3" r="1" fill="white" />
          </g>
        ) : (
          <g
            transform={
              "translate(50 7) scale(" + [1, 0.6, 0.8, 1, 1.14][level] + ") translate(-50 -7)"
            }
          >
            {kind === "dragon" ? (
              <Dragon metal={metal} />
            ) : kind === "bird" ? (
              <Bird metal={metal} />
            ) : (
              <Carp metal={metal} />
            )}
          </g>
        )}
      </g>
    </g>
  );
}
