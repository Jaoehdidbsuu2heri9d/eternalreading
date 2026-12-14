import type { CSSProperties } from "react";
import type { PublicEventTheme } from "@/hooks/useGlobalEventTheme";
import { useId } from "react";
import { EventMotif } from "./EventMotif";

function mark(kind: string, x: number, y: number, size: number, color: string, rotation = 0) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotation}) scale(${size / 24})`} color={color}>
      <EventMotif kind={kind} />
    </g>
  );
}

function SnowVillage({ left, glow }: { left: boolean; glow: string }) {
  const fir = (x: number, y: number, scale: number) => (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path
        d="M0 -92 -12 -62 -7 -64 -19 -43 -12 -44 -24 -23 -16 -24 -30 -3 0 0 30 -3 16 -24 24 -23 12 -44 19 -43 7 -64 12 -62Z"
        fill="#103442"
      />
      <path
        d="M0 -92 -12 -63 -3 -69 3 -67 9 -69ZM-5 -62 -18 -44 -7 -49 -2 -47 6 -52 13 -51 7 -60 3 -56ZM-10 -42 -23 -24 -9 -30 -4 -27 6 -32 19 -30 12 -39 3 -36 -3 -39ZM-13 -22 -29 -4 -10 -12 -4 -10 4 -16 20 -11 12 -20 2 -17 -4 -21Z"
        fill="#dbf6ff"
      />
      <path
        d="M-18 -44 -7 -49 -1 -47 6 -52 13 -51 5 -46 -4 -43 -9 -46ZM-22 -24 -9 -30 -4 -27 6 -32 19 -30 4 -27 -3 -23 -9 -26Z"
        fill="#77afd1"
      />
    </g>
  );
  return (
    <>
      <path
        d="M0 108 55 72 63 77 110 49 144 73 185 48 217 70 293 30 340 52V120H0Z"
        fill="#4e81a3"
      />
      <path
        d="M50 78 110 49 144 73 111 60 98 69 100 62ZM147 72 185 48 208 64 183 55 161 71Z"
        fill="#99c7dc"
      />
      <path d="M0 103 82 82 125 90 192 68 214 81 320 42V120H0Z" fill="#255778" />
      <path d="M0 117Q66 79 175 94T320 79V120H0Z" fill="#c3e6fe" />
      {fir(121, 94, 0.45)}
      {fir(140, 95, 0.62)}
      {fir(267, 86, 0.73)}
      {left ? (
        <>
          {fir(204, 103, 1)}
          {fir(170, 108, 0.7)}
          <path d="M320 16Q181 66 67 -6" fill="none" stroke="#182735" strokeWidth="1.6" />
          {[95, 124, 154, 184, 214, 244, 274, 304].map((x) => {
            const y = 35 - 0.00185 * (x - 211) ** 2;
            return (
              <g key={x}>
                <circle cx={x} cy={y} r="15" fill={glow} />
                <circle cx={x} cy={y} r="2.4" fill="#fff7b6" />
              </g>
            );
          })}
        </>
      ) : (
        <g transform="translate(170 44)">
          <path fill="#592832" d="M1 28 22 6H65L85 28V57H1Z" />
          <path fill="#a64438" d="M1 28 22 6 42 28V57H1Z" />
          <path d="M-4 29 21 2H68L91 29H42L21 10 0 32" fill="#264566" />
          <path
            d="M-6 27 18 1Q22 -2 28 0H66Q71 0 73 4L92 25Q87 29 80 25L51 26 43 24 22 8 0 31Q-6 33 -6 27"
            fill="#f1fbff"
          />
          <path d="M58 12V-5H67V12" fill="#803e44" />
          <path d="M56 -5H69" stroke="#fff" strokeWidth="4" />
          <path
            d="M62 -12Q56 -19 68 -23T64 -37"
            fill="none"
            stroke="#d6f3ff"
            strokeWidth="4"
            opacity=".4"
          />
          <path d="M15 55V36H27V55" fill="#331c30" />
          <circle cx="21" cy="23" r="5" fill="#fff294" />
          {[8, 34, 52, 69].map((x) => (
            <g key={x}>
              <circle cx={x} cy="42" r="17" fill={glow} />
              <path fill="#ffdf87" d={`M${x - 4} 36h8v11h-8z`} />
              <path stroke="#9a4a30" d={`M${x} 36v11m-4 -6h8`} />
            </g>
          ))}
        </g>
      )}
      <path d="M0 117Q72 112 159 99T320 108V120H0Z" fill="#f1fbff" />
      <path d="M40 120Q121 104 193 111T320 89V120" fill="#7eadd3" />
      {fir(289, 110, 1.13)}
      {fir(256, 119, 0.59)}
      {fir(311, 122, 0.8)}
      {mark("snow", 84, 39, 23, "#e0f9ff", 14)}
      {mark("snow", 149, 20, 15, "#fff", 26)}
      <path
        d="M58 81h.2M104 20h.2M184 29h.2M277 17h.2M116 41h.2M239 11h.2M269 56h.2M171 66h.2M67 58h.2M156 88h.2M229 36h.2M201 39h.2M93 91h.2M123 12h.2M173 9h.2M247 66h.2M289 51h.2"
        stroke="#fff"
        strokeLinecap="round"
        strokeWidth="2.7"
      />
    </>
  );
}

const festive = ["#ff728b", "#86f8ed", "#ffdf67", "#b79cff"];
const accent = "var(--event-accent)";

function Scene({ kind, left, glow }: { kind: string; left: boolean; glow: string }) {
  switch (kind) {
    case "snow":
      return <SnowVillage left={left} glow={glow} />;
    case "bats":
      return (
        <>
          <circle cx="212" cy="52" r="75" fill={glow} />
          <circle cx="212" cy="52" r="37" fill="#ffb359" />
          <path
            d="M71 54Q100 47 147 51Q153 42 186 51L228 54ZM201 70Q259 61 324 63V70Z"
            fill="#5b214a"
            opacity=".53"
          />
          <path d="M0 120Q144 68 210 87L320 69V120" fill="#321640" />
          <path
            fill="#110c20"
            d="M15 120 140 99 152 78 177 90 207 91 225 85V55H219L232 26 244 55H240V69L251 58V31H246L258 4 270 31H265V54L282 66V48H279L290 21 301 48H297V86L320 94V120"
          />
          <path
            stroke="#ffae3e"
            strokeWidth="3"
            d="M231 59v7M257 37v7M259 72v8M289 51v8M279 81v5M232 73v4"
          />
          {mark("bats", 190, 43, 51, "#130719", -12)}
          {mark("bats", 133, 66, 31, "#1a0c2c", 15)}
          {mark("bats", 119, 31, 21, "#160820", 27)}
        </>
      );
    case "flowers":
      return (
        <>
          <path d="M0 120Q83 50 186 78T320 48V120Z" fill="#539690" />
          <path d="M0 120Q93 70 200 90Q288 50 320 80V120Z" fill="#315d61" />
          {(
            [
              [168, 70, -24, "#bf9afa"],
              [262, 62, 17, "#f7a9db"],
              [217, 83, 6, "#80ecd8"],
            ] as const
          ).map(([x, y, a, color]) => (
            <g key={x} transform={`translate(${x} ${y}) rotate(${a})`}>
              <path
                d="M0 -38C17 -38 27 -5 27 6A27 27 0 0 1 -27 6C-27 -5 -17 -38 0 -38Z"
                fill={color}
              />
              <path
                d="M-21 -17Q0 -11 21 -17M-24 15Q0 21 24 15"
                stroke="#ffefac"
                strokeWidth="6"
                fill="none"
              />
              <path d="M-26 -4 -12 5 0 -3 12 5 26 -4" stroke="white" strokeWidth="4" fill="none" />
              <path
                d="M-9 -25Q-4 -33 2 -32"
                stroke="white"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
                opacity=".7"
              />
            </g>
          ))}
          <path d="M0 120Q82 90 184 101Q251 86 320 92V120Z" fill="#254458" />
          {mark("flowers", 106, 78, 46, "#ffafce", 18)}
          {mark("flowers", 138, 96, 34, "#fff7d6", -20)}
          {mark("flowers", 257, 99, 33, "#ff89a4", 23)}
          {mark("flowers", 298, 86, 54, "#ffedb5", 12)}
        </>
      );
    case "petals":
    case "embers": {
      const autumn = kind === "embers";
      const branch = kind === "petals";
      const bloom = autumn ? "embers" : "flowers";
      const palette = autumn
        ? ["#f57237", "#ffbf4c", "#cf3225"]
        : ["#ff98bc", "#fff1d7", "#ed6194"];
      return (
        <g transform={branch ? "translate(0 120) scale(1 -1)" : undefined}>
          <path
            d="M350 139Q247 57 81 50Q185 49 257 75L212 28 281 79 320 84M148 57 112 24 166 58"
            fill={autumn ? "#461e2b" : "#411730"}
          />
          <path
            d="M120 75Q153 27 203 65Q162 60 120 75M191 65Q220 25 283 13Q219 35 191 65M283 88Q244 88 212 100Q254 99 283 92"
            fill={autumn ? "#b93623" : "#717e54"}
          />
          {(
            [
              [80, 46, 22],
              [135, 63, 39],
              [152, 27, 24],
              [184, 52, 48],
              [213, 84, 32],
              [218, 34, 25],
              [253, 48, 53],
              [277, 93, 68],
              [311, 43, 46],
              [113, 20, 15],
              [264, 16, 17],
              [154, 99, 17],
            ] as const
          ).map(([x, y, s], i) => (
            <g key={i}>{mark(bloom, x, y, s, palette[(i + Number(left)) % 3]!, i * 37)}</g>
          ))}
          {mark(branch ? "petals" : bloom, 105, 99, 23, palette[0]!, 35)}
          {mark(branch ? "petals" : bloom, 62, 79, 13, palette[1]!, -24)}
        </g>
      );
    }
    case "fireworks":
      return (
        <>
          <path
            d="M0 120V113H74V99H93V86H109V103H124V95H171V87H181V74H186V59H189V74H194V87H214V92H233V76H243V85H258V87H274V94H296V67H307V82H320V120Z"
            fill="#0b0c27"
          />
          <path
            stroke="#ffe9a5"
            strokeWidth="4"
            strokeDasharray="1.5 3"
            d="M101 93v8M188 80v20M238 80v21M247 95v7M301 71v23"
          />
          {mark("fireworks", 238, 42, 106, "#ffdc73")}
          {mark("fireworks", 151, 53, 68, "#a9dfff", 15)}
          {mark("fireworks", 296, 24, 48, "#ff8598", 5)}
          {mark("fireworks", 89, 30, 35, "#fff")}
        </>
      );
    case "aurora":
    case "lanterns":
      return (
        <>
          <path d="M0 83C98 43 150 -29 233 20S329 38 326 17V0H0" fill="#6fffe2" opacity=".23" />
          <path
            d="M0 93C119 47 153 -19 229 27S315 49 332 24"
            fill="none"
            stroke="#92ffff"
            strokeWidth="4"
            opacity=".4"
          />
          <circle cx="200" cy="61" r="60" fill={glow} />
          <circle cx="200" cy="61" r="29" fill={kind === "aurora" ? "#ffe183" : "#d9edff"} />
          <path fill="#235486" d="M0 103 94 62 164 88 270 42 320 70V120H0Z" />
          <path fill="#101f41" d="M0 115 99 79 202 106 287 66 320 79V120H0Z" />
          {kind === "lanterns" ? (
            (
              [
                [120, 58, 25],
                [282, 57, 63],
                [230, 84, 32],
                [172, 27, 16],
                [79, 27, 14],
              ] as const
            ).map(([x, y, s], i) => (
              <g key={i}>
                <circle cx={x} cy={y} r={s} fill={glow} />
                {mark("lanterns", x, y, s, "#ff8638", i % 2 ? 8 : -6)}
              </g>
            ))
          ) : (
            <>
              <path fill="#2779a0" d="M0 85H320V120H0Z" />
              <path
                stroke="#fff0ae"
                strokeWidth="2"
                d="M177 88h45M195 93h32M183 96h23M193 102h25M176 107h22M202 114h7"
              />
              <path
                fill="#091731"
                d="M270 120Q277 77 261 41 254 71 224 78Q227 55 251 39 227 45 207 32Q224 19 253 30 242 11 223 6 248 2 262 24 277 0 310 13 282 15 272 32 312 21 319 56 300 39 270 41 295 49 295 71 280 52 267 48 285 83 280 112L320 99V120Z"
              />
            </>
          )}
        </>
      );
    case "ribbons":
    case "confetti":
      return (
        <>
          <g strokeWidth="7" fill="none">
            <path stroke="#f94c8b" d="M320 115Q172 96 216 41C247 2 299 86 121 87" />
            <path stroke="#ffcb39" d="M167 -8C137 73 93 18 160 35S224 131 292 90 216 -4 302 3" />
          </g>
          {Array.from({ length: 26 }, (_, i) => (
            <g key={i}>
              {mark(
                kind,
                60 + ((i * 97) % 260),
                7 + ((i * 39) % 108),
                8 + (i % 12),
                festive[i % 4]!,
                i * 97,
              )}
            </g>
          ))}
        </>
      );
    case "hearts":
      return (
        <>
          <path
            d="M288 -20C148 0 277 83 260 134M320 119Q203 19 65 67"
            fill="none"
            stroke="#fca5a5"
            strokeWidth="2"
            opacity=".7"
          />
          {mark(kind, 245, 55, 88, "#ec3966", 16)}
          {mark(kind, 178, 75, 58, "#ffadba", -19)}
          {mark(kind, 123, 35, 30, "#fb547f", 21)}
          {mark(kind, 302, 97, 40, "#ffabb2", -18)}
        </>
      );
    default:
      return (
        <>
          <g fill="none" stroke={accent} opacity=".65" transform="rotate(-24 216 60)">
            <ellipse cx="216" cy="60" rx="143" ry="37" />
            <ellipse cx="216" cy="60" rx="116" ry="30" strokeDasharray="2 6" />
            <circle cx="212" cy="60" r="48" />
          </g>
          <circle cx="212" cy="60" r="70" fill={glow} />
          {mark(kind, 212, 58, 88, accent, -9)}
          {mark(kind, 135, 33, 36, "#fff4cd", 16)}
          {mark(kind, 295, 76, 48, accent, 22)}
          {mark(kind, 150, 98, 24, accent, 12)}
        </>
      );
  }
}

/** Fade the inside edge into the banner so long headlines can wrap independently. */
function EventScenery({ kind, left = false }: { kind: string; left?: boolean }) {
  const id = useId();
  const glow = `url(#${id})`;
  if (kind === "none") return null;
  return (
    <svg
      aria-hidden="true"
      className={left ? "event-scene event-scene--left" : "event-scene"}
      viewBox="0 0 320 120"
      preserveAspectRatio="xMaxYMax meet"
    >
      <defs>
        <radialGradient id={id}>
          <stop stopColor="#fff4b5" />
          <stop offset=".38" stopColor="#ffb133" stopOpacity=".42" />
          <stop offset="1" stopColor="#ff8536" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path
        fill="none"
        stroke="white"
        strokeLinecap="round"
        opacity=".67"
        strokeWidth="1.6"
        d="M100 18h.1M70 68h.1M27 51h.1M157 11h.1M170 32h.1M182 55h.1M110 84h.1M255 77h.1M263 25h.1M311 11h.1M261 108h.1M308 45h.1M135 80h.1M178 98h.1M138 19h.1"
      />
      {mark("sparkles", 111, 33, 10, "#fff")}
      {mark("sparkles", 281, 15, 8, "#fff")}
      <Scene kind={kind} left={left} glow={glow} />
    </svg>
  );
}

type SceneTheme = Pick<
  PublicEventTheme,
  "decoration" | "accent_color" | "primary_color" | "background_color" | "secondary_color"
>;

export function EventBackdrop({
  theme,
  thumbnail = false,
}: {
  theme: SceneTheme;
  thumbnail?: boolean;
}) {
  const kind = theme.decoration;
  return (
    <div
      aria-hidden="true"
      className={thumbnail ? "event-backdrop event-backdrop--thumbnail" : "event-backdrop"}
      data-event-decoration={kind}
      style={
        {
          "--event-primary": theme.primary_color,
          "--event-secondary": theme.secondary_color,
          "--event-accent": theme.accent_color,
          "--event-background": theme.background_color,
        } as CSSProperties
      }
    >
      {!thumbnail && <EventScenery kind={kind} left />}
      <EventScenery kind={kind} />
    </div>
  );
}
