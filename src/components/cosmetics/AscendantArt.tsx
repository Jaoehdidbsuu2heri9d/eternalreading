import { useEffect, useId, useRef, type CSSProperties } from "react";
import { usePerformance } from "@/components/PerformanceProvider";
import { observeNearViewport } from "@/hooks/use-near-viewport";
import { type Aura } from "@/lib/frame-style";
import "./ascendant.css";

// Visible previews share a small motion budget. A dialog always has its own slot.
const visible = new Set<SVGSVGElement>();
function prioritize() {
  let count = 0;
  for (const el of visible) {
    const detail =
      el.closest('[role="dialog"]') ||
      el.closest("button:hover") ||
      el.parentElement?.closest("button:focus-visible");
    el.dataset["running"] = String(Boolean(detail) || count++ < (window.innerWidth < 640 ? 3 : 6));
  }
}
const sequence = (n: number) => Array.from({ length: n }, (_, i) => i);
const lag = (seconds: number) => ({ animationDelay: seconds + "s" });
type Paint = { metal: string; light: string; level: number; small: boolean };
function Wyrm({ metal, light, level, small }: Paint) {
  return (
    <>
      <path
        className="aa-breathe"
        fill={light}
        d="M-64 32Q-50 10-69-5L-55-2Q-68-28-37-52L-40-30L-15-45L-39 19Z"
      />
      <g className="aa-hunt">
        <path d="M8-52A52 52 0 0 0 -12 51L-13 49A49 49 0 0 1 8-46Z" fill={metal} />
        {sequence(small ? 8 : 17)
          .reverse()
          .map((i) => {
            const angle = -i * (small ? 22 : 12);
            return (
              <g
                key={i}
                transform={
                  "rotate(" + angle + ") translate(0 -52) scale(" + (1 - i / (small ? 9 : 19)) + ")"
                }
              >
                <g className="aa-coil" style={lag(-3 + i * 0.18)}>
                  {i % 3 === 0 && <circle r="12" className="aa-smoke" fill={light} />}
                  <path
                    d="M9 3Q0 11-10 4L-13-2 -8-6 -12-14 4-7Z"
                    stroke="currentColor"
                    strokeWidth=".85"
                    fill="#15102c"
                  />
                  <path d="M-9-5L-4 0 -7 5 3 4 7-3Z" fill={metal} />
                  {level >= 2 && <path d="M-9-8L4-4 -3-1Z" fill="#fbf2ff" />}
                  <path
                    className="aa-arc"
                    style={lag(-i * 0.07)}
                    d="M-8-5L1-2 5 4"
                    stroke="white"
                    strokeWidth="2"
                  />
                </g>
              </g>
            );
          })}
        <g transform="translate(4 -51) rotate(12)">
          <path
            d="M-9-3L-26-17 -9-12 -4-7 -10-16 3-10 8-5 21-2 20 4 8 4 15 8 2 9 -14 4 -23 8Z"
            stroke="#d5b3ff"
            fill="#100921"
          />
          <path d="M-22-15L-4-7 8-4 -4 1 -12 6 -8-3ZM6 0L19-2 15 2 10 2Z" fill={metal} />
          <path d="M7 3L9 7 11 3M15 4L17 7 18 3" fill="#ffeede" />
          <path className="aa-eye" d="M-1-4L7-2 3 0Z" fill="white" />
          <path d="M18-1Q32-12 36 2T46 12" fill="none" stroke="currentColor" />
          {level >= 1 && <path d="M-3-8L-11-21 -2-14 3-9 -1-18 10-6Z" fill={metal} />}
        </g>
      </g>
      <path
        className="aa-arc"
        d="M-16-59L-38-44 -31-43 -56-15 -48-17 -53 14 M-41-32L-58-37 -63-27 M55-20L50 8 60 2 39 36 48 35 24 57"
        fill="none"
        stroke="#eee1ff"
        strokeWidth="1.6"
      />
    </>
  );
}
function Empire({ metal, light, level }: Paint) {
  return (
    <>
      <circle cx="0" cy="-26" r="39" fill={light} stroke="currentColor" strokeWidth="1.3" />
      <path fill="currentColor" d="M-35-43A39 39 0 0 1 38-34Q9-76-35-43" />
      {[1, -1].map((s) => (
        <g key={s} transform={"scale(" + s + " 1)"}>
          <path
            d="M21 45L42 47 40 38 56 31 52 17 65 5 55-8 59-38 37-31 47-12 44 12Z"
            fill="#1b1123"
            stroke={metal}
            strokeWidth="2"
          />
          <path fill={metal} d="M48-18L60 4 49 16 45 3Z" />
          <path
            className="aa-crack"
            style={lag(s === 1 ? 0 : -0.45)}
            fill="none"
            stroke="#ffe4bb"
            strokeWidth="1.8"
            strokeDasharray="110"
            d="M56-32L49-18 55-3 49 6 55 29 40 32 36 43 25 44M49 6L62 5"
          />
          {level >= 2 && <path d="M34-36L35-61 42-47 55-50 45-24Z" fill={metal} stroke="#260c26" />}
        </g>
      ))}
      <g className="aa-serpent">
        <path
          fill={metal}
          d="M-56 10Q-55 59-9 51Q26 41 40 26L36 16 50 8 47-1 61 10 56 24 52 16Q50 40 15 54Q-38 77-56 10"
        />
        <path d="M46 10L56 11 51 14Z" fill="white" />
      </g>
      <circle className="aa-wave" r="47" fill="none" stroke="currentColor" strokeWidth="2" />
    </>
  );
}
function Wings({ metal, level, small, fire = false }: Paint & { fire?: boolean }) {
  return (
    <>
      {[-1, 1].map((s) => (
        <g key={s} transform={"scale(" + s + " 1) translate(" + (fire ? "5 0" : "42 12") + ")"}>
          <g className="aa-open">
            {sequence(small ? 4 : 7)
              .reverse()
              .map((i) => (
                <g key={i} transform={"rotate(" + i * 10 + ")"}>
                  <g className="aa-feather" style={lag(-i * 0.14)}>
                    <path
                      d={
                        fire
                          ? "M0 2Q5-18 25-22L18-14 31-15Q21-2 0 4"
                          : "M0 12Q-7-29 26-55Q24-40 17-33L22-35Q17-14 0 12"
                      }
                      fill={i % 2 ? metal : fire ? "#ff6728" : "#fff4d9"}
                      stroke={fire ? "#ab281e" : "#966032"}
                      strokeWidth=".75"
                    />
                    <path
                      fill="none"
                      stroke={fire ? "#ffeb88" : "#efc573"}
                      d={fire ? "M1 0L24-15" : "M0 10Q4-19 22-48"}
                    />
                  </g>
                </g>
              ))}
            {level >= 1 && !fire && (
              <path d="M0 15L0-8 11-19 9-7 17-9 13 6Z" fill={metal} stroke="#fff6c1" />
            )}
          </g>
        </g>
      ))}
    </>
  );
}
function Heaven(p: Paint) {
  return (
    <>
      <g className="aa-breathe">
        {sequence(13).map((i) => (
          <path
            key={i}
            transform={"rotate(" + (i - 6) * 12 + ")"}
            fill={p.light}
            d="M-6-42L0-71 6-42Z"
          />
        ))}
      </g>
      <g transform="translate(0 -54) scale(1 .34)">
        <g className="aa-spin">
          <circle r="34" stroke={p.metal} strokeWidth="5" />
          <circle r="39" stroke="#fff2bb" strokeWidth="3" strokeDasharray="2 2 5 4" />
        </g>
      </g>
      <Wings {...p} />
      <path d="M-20 45L0 50 20 45 0 66Z" stroke="#ffefb2" fill={p.metal} />
      <path d="M-6 53L0 46 6 53 0 62Z" fill="#fffaed" />
      <circle className="aa-wave" r="46" stroke="#fff6c2" strokeWidth="4" />
    </>
  );
}
function Cosmos({ metal, light, level, small }: Paint) {
  return (
    <>
      <circle r="54" fill="#090617" stroke={metal} strokeWidth="3" />
      <circle r="55" className="aa-breathe" stroke={light} strokeWidth="12" />
      {sequence(small ? 4 : 12).map((i) => (
        <g transform={"rotate(" + i * 137 + ")"} key={i}>
          <path
            d="M0-3L1-1 3 0 1 1 0 3 -1 1 -3 0 -1-1Z"
            fill="#fffdf5"
            className="aa-fall"
            transform="translate(0 -56)"
            style={lag(-i * 0.47)}
          />
        </g>
      ))}
      <g transform="rotate(-24) scale(1 .34)">
        {[66, 60, 52].map((r, i) => (
          <circle
            key={r}
            r={r}
            className="aa-spin"
            stroke={i === 1 ? "white" : metal}
            strokeDasharray="60 12 20 35"
            strokeWidth={i === 1 ? 2 : 6}
            style={{
              animationDuration: 10 - i * 3 + "s",
              animationDirection: i === 1 ? "reverse" : "normal",
            }}
          />
        ))}
      </g>
      <circle className="aa-wave" r="50" stroke="currentColor" strokeWidth="2" />
      {level >= 2 && (
        <g transform="rotate(58) scale(1 .55)">
          <circle
            r="63"
            className="aa-spin"
            stroke="white"
            strokeDasharray="23 50"
            strokeWidth="2"
          />
        </g>
      )}
    </>
  );
}
function Phoenix(p: Paint) {
  return (
    <>
      {[-1, 1].map((s) => (
        <g key={s} transform={"scale(" + s + " 1)"}>
          <path
            className="aa-flame"
            fill={p.metal}
            d="M8 47Q50 29 46-11L55 3 60-24Q70 9 54 19L65 14Q51 47 8 55Z"
          />
        </g>
      ))}
      <g className="aa-flight">
        <g transform="translate(0 -49)">
          <g className="aa-rebirth">
            <Wings {...p} fire />
            <path
              d="M-3 0Q-14 12-45 22L-33 12Q-50 15-58 9Q-32 10-17-1Z"
              fill={p.metal}
              className="aa-feather"
            />
            <path
              d="M-8 3Q-3-7-12-14L-4-11 -4-18 2-12Q7-13 10-9L18-6 8-5 3 4 -6 12Z"
              fill={p.metal}
              stroke="#86360f"
            />
            <path d="M2-10L8-8 5-6Z" fill="#400e09" />
          </g>
        </g>
      </g>
    </>
  );
}
function Blades({ metal, small, level }: Paint) {
  return (
    <>
      <circle r="52" stroke={metal} strokeWidth="2" strokeDasharray="3 4 16 2" />
      {[-1, 0, 1].map((s, i) => (
        <g key={s} transform={"rotate(" + s * 86 + ") translate(0 -51)"}>
          <g
            className="aa-blade"
            style={{ ...lag(-0.3 * i), "--angle": s * 14 + "deg" } as CSSProperties}
          >
            <path d="M-40-2L10-6 0 2Z" fill="currentColor" opacity=".5" />
            <path d="M-34 0L-23-4H11V4H-23Z" fill="#f3f7ff" stroke="#263254" />
            <path d="M-34 0H11V4H-23Z" fill={metal} />
            <path
              d="M10 0L16-11 17-5 15 0 17 5 16 11Z M15-2H30V2H15Z"
              fill={metal}
              stroke="#342550"
            />
            <path d="M31-3L34 0 31 3 28 0Z" fill="white" />
          </g>
        </g>
      ))}
      <path className="aa-cut" d="M-64 24Q-23 67 61 35Q-19 77-64 24" fill="#fff" />
      {sequence(small ? 3 : level + 6).map((i) => (
        <g key={i} transform={"rotate(" + 137 * i + ")"}>
          <path
            transform="translate(0 -50)"
            className="aa-petal"
            style={lag(-i * 0.81)}
            d="M0 0Q-9-7-1-9L1-6 3-9Q6-5 0 0"
            fill="#ffb8d7"
          />
        </g>
      ))}
    </>
  );
}
const scenes = {
  shadow: Wyrm,
  ruby: Empire,
  divine: Heaven,
  void: Cosmos,
  phoenix: Phoenix,
  swords: Blades,
};
export function AscendantArt({
  kind,
  level = 0,
  size,
  color,
  active,
}: {
  kind: Aura;
  level?: number | undefined;
  size: number;
  color: string;
  active: boolean;
}) {
  const id = "asc" + useId().replace(/[^a-z0-9_-]/gi, "");
  const { mode, hidden, ready, reducedMotion } = usePerformance();
  const ref = useRef<SVGSVGElement>(null);
  const live = ready && active && !hidden && !reducedMotion && mode !== "light";
  useEffect(() => {
    const el = ref.current;
    if (!live || !el) return;
    const owner = el.closest("button");
    function react() {
      if (el && visible.delete(el)) {
        visible.add(el);
        prioritize();
      }
    }
    owner?.addEventListener("focus", react);
    owner?.addEventListener("pointerenter", react);
    const release = observeNearViewport(el, "0px", (near) => {
      if (near) visible.add(el);
      else {
        visible.delete(el);
        el.dataset["running"] = "false";
      }
      prioritize();
    });
    return () => {
      owner?.removeEventListener("focus", react);
      owner?.removeEventListener("pointerenter", react);
      release();
      visible.delete(el);
      prioritize();
    };
  }, [live]);
  const small = size < 60 || mode !== "full";
  const Scene = scenes[kind];
  const metal = "url(#" + id + "m)",
    light = "url(#" + id + "l)";
  return (
    <svg
      ref={ref}
      aria-hidden="true"
      className="ascendant"
      data-aura={kind}
      data-quality={mode}
      data-live={live}
      data-level={level}
      viewBox="-72 -72 144 144"
      fill="none"
      style={{ color }}
    >
      <defs>
        <mask id={id} maskUnits="userSpaceOnUse" x="-92" y="-92" width="184" height="184">
          <rect x="-92" y="-92" width="184" height="184" fill="white" />
          <circle r="44.6" fill="black" />
        </mask>
        <linearGradient id={id + "m"} x1="0" y1="0" x2=".7" y2="1">
          <stop stopColor="#190e31" />
          <stop offset=".24" stopColor="currentColor" />
          <stop offset=".41" stopColor={level >= 3 ? "#ffdf83" : "#fff9e8"} />
          <stop offset=".55" stopColor="currentColor" />
          <stop offset=".8" stopColor={level >= 4 ? "#ecf4ff" : "#4c2849"} />
          <stop offset="1" stopColor="currentColor" />
        </linearGradient>
        <radialGradient id={id + "l"}>
          <stop stopColor="currentColor" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".05" />
        </radialGradient>
      </defs>
      <g mask={"url(#" + id + ")"}>
        <circle r="48" stroke={metal} strokeWidth="5" />
        <circle r="46" stroke="#fff4d9" strokeWidth=".7" />
        <Scene metal={metal} light={light} level={level} small={small} />
        {level >= 1 && (
          <path d="M-21 44L-10 54 0 57 10 54 21 44 0 50Z" fill={metal} stroke="#ffe9ce" />
        )}
        {level >= 2 && (
          <g className="aa-spin">
            <circle r="59" stroke={metal} strokeDasharray="4 11 1 4" strokeWidth="2" />
          </g>
        )}
        {level >= 3 &&
          [-1, 1].map((s) => (
            <path
              key={s}
              transform={"scale(" + s + " 1)"}
              d="M6 54L22 48 29 38 26 49 41 42 29 56 13 55 5 63Z"
              stroke="#ffe2a1"
              fill={metal}
            />
          ))}
        {level >= 4 && (
          <g className="aa-breathe">
            <path d="M-13 54L-8 47 0 53 8 47 13 54 0 69Z" fill={metal} stroke="#fff6dd" />
            <path d="M0 52L5 58 0 65 -5 58Z" fill="white" />
          </g>
        )}
        {level >= 5 && (
          <g className="aa-corona">
            {sequence(12).map((i) => (
              <path
                transform={"rotate(" + 30 * i + ")"}
                key={i}
                d="M0-70L4-56 0-50 -4-56Z"
                fill={metal}
                stroke="#fff1bb"
              />
            ))}
          </g>
        )}
        {sequence(small ? 3 : 9).map((i) => (
          <path
            className="aa-spark"
            key={i}
            transform={
              "translate(" + (i % 2 ? 1 : -1) * (46 + ((i * 7) % 14)) + " " + (41 - i * 9) + ")"
            }
            d="M0-4L1 0 0 3 -2 0Z"
            style={lag(-i * 0.48)}
            fill={i % 2 ? "currentColor" : "#fff5d4"}
          />
        ))}
      </g>
    </svg>
  );
}
