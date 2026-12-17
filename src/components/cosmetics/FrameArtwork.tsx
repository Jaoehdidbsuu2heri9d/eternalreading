import { useId } from "react";
import { usePerformance } from "@/components/PerformanceProvider";
import { cn } from "@/lib/utils";
import { RARITY_COLOR, useVisibleAnim } from "@/lib/cosmetics";
import { cosmeticGeometry, cosmeticMotion, cosmeticPalette } from "@/lib/cosmetic-art";
import { FrameGuardian } from "./FrameGuardian";
import { FrameAccents } from "./FrameAccents";
import "./avatar-effects.css";

type FrameTheme = "fire" | "ice" | "galaxy" | "dark" | "nature" | "electric" | "magic" | "cat" | "bunny" | "halloween" | "christmas" | "easter" | "royal" | "dragon" | "phoenix" | "kitsune" | "moonlit" | "sakura" | "phantom";

function getTheme(slug = "", category = ""): FrameTheme {
  const s = slug.toLowerCase();
  if (s.startsWith("obra-") || s.startsWith("ascensao-") || s === "celeste-carpa") return "magic";
  if (/celestial-dragon/.test(s)) return "dragon";
  if (/eternal-phoenix/.test(s)) return "phoenix";
  if (/galaxy-sovereign/.test(s)) return "galaxy";
  if (/kitsune-spirit/.test(s)) return "kitsune";
  if (/moonlit-garden/.test(s)) return "moonlit";
  if (/bunny-dreamland/.test(s)) return "bunny";
  if (/midnight-cat/.test(s)) return "cat";
  if (/halloween-phantom/.test(s)) return "phantom";
  if (/sakura-spring/.test(s)) return "sakura";
  if (/halloween|hallow|abobora|pumpkin|spooky/.test(s)) return "halloween";
  if (/christmas|natal|santa|snowman|noel/.test(s)) return "christmas";
  if (/easter|pascoa|bunny|coelh/.test(s)) return "easter";
  if (/kitty|kitten|cat|gatinh|paws|patinhas|fofinh/.test(s)) return "cat";
  if (/bunny|coelh/.test(s)) return "bunny";
  if (/chama|flame|oni|ambar|fire/.test(s)) return "fire";
  if (/gelo|cristal|ice|frost/.test(s)) return "ice";
  if (/galax|orbita|eclipse|cosmic|aurora-prism|ordem-lunar|verao/.test(s)) return "galaxy";
  if (/sombra|void|dark|phantom|entidade/.test(s)) return "dark";
  if (/circuit|energia|neon|carnaval|ano-novo/.test(s)) return "electric";
  if (/runas|celestial|tempestade|magic|portal/.test(s)) return "magic";
  if (/eternal|coroa|solar|royal/.test(s)) return "royal";
  if (/aurora|aura|nature|flor/.test(s)) return "nature";
  if (category === "anime") return "fire";
  if (category === "neon") return "electric";
  if (category === "fantasia") return "magic";
  if (category === "especial") return "galaxy";
  return "nature";
}

/** Aro de metal, ornamentos temáticos e mascotes. O retrato permanece sempre livre. */
export function FrameArtwork({
  size,
  rarity = "common",
  color,
  animation = "none",
  slug,
  category,
  accentOnly = false,
  stage,
}: {
  size: number; rarity?: string | null | undefined; color?: string | null | undefined; animation?: string | null | undefined;
  stage?: number | undefined;
  accentOnly?: boolean;
  slug?: string | null | undefined;
  category?: string | null | undefined;
}) {
  const instanceId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const { ref, pausedClass } = useVisibleAnim<HTMLSpanElement>();
  const { ready, mode, hidden, reducedMotion } = usePerformance();
  const palette = cosmeticPalette(color, RARITY_COLOR[rarity ?? "common"] ?? "#94a3b8");
  const tone = palette.base;
  const accent = palette.light;
  const theme = getTheme(slug ?? "", category ?? "");
  const { pad, outer, portraitRadius, rimRadius, compact } = cosmeticGeometry(size);
  const r = rimRadius + .45;
  const gradientId = "frame-tone-" + instanceId;
  const metalId = "frame-metal-" + instanceId;
  const maskId = "frame-portrait-" + instanceId;
  const paint = "url(#" + gradientId + ")";
  const metal = "url(#" + metalId + ")";
  const isPet = ["cat", "bunny", "easter", "kitsune"].includes(theme);
  const motion = cosmeticMotion(animation);
  const canAnimate = ready && mode !== "light" && !hidden && !reducedMotion && (motion !== "none" || accentOnly);
  const detail = canAnimate && !compact && motion !== "none";

  return (
    <span ref={ref} aria-hidden="true" className={cn("pointer-events-none absolute z-[2] frame-artwork avatar-frame", pausedClass)}
      data-theme={theme} data-ornaments={detail} data-animation={motion} data-motion={canAnimate ? "active" : "static"} data-detail={compact ? "compact" : "full"}
      style={{ inset: -pad, width: outer, height: outer, color: tone }}>
      <svg viewBox="0 0 100 100" className="avatar-effect__canvas" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            {palette.stops.map((stop, i) => <stop key={i} offset={`${i * 100 / (palette.stops.length - 1)}%`} stopColor={stop} />)}
          </linearGradient>
          <linearGradient id={metalId} x1="15%" y1="0%" x2="85%" y2="100%">
            <stop stopColor={accent} /><stop offset=".24" stopColor={palette.secondary} /><stop offset=".48" stopColor={palette.dark} /><stop offset=".72" stopColor={tone} /><stop offset="1" stopColor={accent} />
          </linearGradient>
          <mask id={maskId} maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="140" style={{ maskType: "luminance" }}>
            <rect x="-20" y="-20" width="140" height="140" fill="white" />
            <circle cx="50" cy="50" r={portraitRadius + .05} fill="black" />
          </mask>
        </defs>

        <g mask={`url(#${maskId})`}>
          {/* Keep the portrait and metal fixed, including during spin. */}
          <circle cx="50" cy="50" r={r} stroke={palette.dark} strokeWidth="3.5" />
          <circle cx="50" cy="50" r={r} stroke={metal} strokeWidth={rarity === "common" ? "1.8" : "2.3"} />
          <circle cx="50" cy="50" r={r - .9} stroke={accent} strokeWidth=".35" opacity=".65" />
          <circle cx="50" cy="50" r={r + 3.5} stroke={paint} strokeWidth=".55" strokeDasharray={theme === "magic" ? ".8 3" : theme === "electric" ? "12 3 2 3" : theme === "ice" ? "3 4" : undefined} opacity=".5" />
          <circle cx="50" cy="50" r={r + .3} stroke={accent} strokeWidth=".8" pathLength="100" strokeDasharray="15 85" transform="rotate(-120 50 50)" className="avatar-frame__highlight" />

          {compact && <path d="M50 4l1.8 3.5L50 11l-1.8-3.5Z" fill={metal} stroke={accent} strokeWidth=".5" />}
          {!compact && <>
            <g stroke={accent} strokeWidth=".5" opacity=".65">
              <path d="M18 16l3 3 M79 81l3 3 M16 82l3-3 M81 21l3-3" />
            </g>

        {/* Fire, ice, galaxy and elemental ornaments. */}
        {theme === "fire" && <g className="avatar-frame__flames" stroke={accent} strokeWidth=".85" fill={metal}>
          <path d="M12 54C-1 47 13 39 5 28Q13 31 12 38C19 33 10 28 24 15Q20 22 24 28Q29 36 17 48Z" />
          <path d="M76 83C66 73 84 69 76 55Q84 58 84 66Q93 57 88 44C105 57 89 79 76 83Z" />
          <path d="M11 49Q11 44 17 38L19 31 M79 79Q90 70 91 59" stroke="#ffe0af" strokeWidth=".7" fill="none" />
        </g>}
        {theme === "ice" && <g stroke={accent} strokeWidth=".85" strokeLinecap="round" className="avatar-frame__snow">
          <path d="M42 12L46 2 50-3 54 5 53 12 48 15Z M47 88l-1 8 4 7 5-8-2-7Z" fill={paint} fillOpacity=".65" strokeWidth=".7" />
          <path d="M50-3L48 15 54 5 M50 88v15" strokeWidth=".5" opacity=".8" />
          <path d="M17 20v12 M12 23l10 6 M22 23l-10 6 M78 68v12 M73 71l10 6 M83 71l-10 6" />
          <path d="M50 17v8 M46 19l8 4 M54 19l-8 4 M32 83v6 M29 84l6 3 M35 84l-6 3" />
        </g>}
        {theme === "galaxy" && <g className="avatar-frame__galaxy" stroke={accent} strokeWidth=".65">
          <ellipse cx="50" cy="50" rx="48" ry="21" transform="rotate(-35 50 50)" opacity=".65" />
          <circle cx="87" cy="23" r="3.2" fill={metal} /><circle cx="12" cy="76" r="2.5" fill={metal} />
          <ellipse cx="12" cy="76" rx="5" ry="1.6" transform="rotate(-25 12 76)" />
          <path d="M26 10l12-5 6 3 M59 95l9-6 8 1" opacity=".55" />
          <path d="M24 10h4 M26 8v4 M36 5h4 M38 3v4 M66 89h4 M68 87v4" strokeWidth=".6" />
        </g>}
        {theme === "electric" && <g className="avatar-frame__lightning" stroke={accent} strokeWidth=".8" strokeLinejoin="round">
          <path d="M23 10 8 28h8L10 42 29 20h-9l9-10Z" fill={metal} />
          <path d="M85 58 71 80h9l-8 11 20-19h-8l9-14Z" fill={metal} />
          <path d="M29 10h8l4-4h8 M71 90h-8l-4 4h-8" opacity=".7" strokeWidth=".55" />
        </g>}
        {theme === "magic" && <g className="avatar-frame__runes" stroke={accent} strokeWidth=".8" fill={metal}>
          <path d="M50 1l5 7-5 7-5-7Z M5 50l7-5 7 5-7 5Z M50 85l5 7-5 7-5-7Z M81 50l7-5 7 5-7 5Z" />
          <circle cx="50" cy="50" r="45" strokeDasharray=".5 5" strokeWidth=".55" fill="none" opacity=".7" />
          <path d="M50 4v7 M8 50h8 M50 89v7 M84 50h8" strokeWidth=".45" />
        </g>}
        {theme === "nature" && <g className="avatar-frame__leaves" stroke={accent} strokeWidth=".7" fill={paint} fillOpacity=".7">
          <path d="M12 38C9 26 18 20 27 20C27 30 22 38 12 38Z M73 79C70 67 79 61 88 61C88 71 83 79 73 79Z" />
          <path d="M13 38l11-13 M74 79l11-13 M18 32l-4-5m4 5 7-1 M79 73l-4-5m4 5 7-1" strokeWidth=".55" />
          <path d="M29 15Q38 7 44 8 M70 85Q62 93 56 92" fill="none" strokeWidth=".6" />
          <circle cx="30" cy="12" r="1.4" fill={accent} /><circle cx="67" cy="89" r="1.4" fill={accent} />
        </g>}
        {theme === "dark" && <g className="avatar-frame__shadow" stroke={palette.secondary} strokeWidth=".7" fill={palette.dark}>
          <path d="M15 27l5-8 5 8-5 8Z M75 73l5-8 5 8-5 8Z" />
          <path d="M50 0l3 7-3 5-3-5Z M0 50l7-3 5 3-5 3Z M100 50l-7-3-5 3 5 3Z" />
          <path d="M20 19v16 M80 65v16 M50 0v12" stroke={accent} strokeWidth=".45" opacity=".7" />
        </g>}
        {theme === "royal" && <g className="avatar-frame__crown" stroke={accent} strokeWidth=".8" fill={metal}>
          <path d="M33 10L28 0l13 6 9-9 9 9 13-6-5 10Z" />
          <path d="M34 11h32l-2 4H36Z" />
          <path d="M50 1l2 4-2 3-2-3Z" fill={palette.dark} strokeWidth=".55" />
          <path d="M36 12h7 M57 12h7" strokeWidth=".45" />
          <circle cx="32" cy="3" r="1" fill={accent} /><circle cx="68" cy="3" r="1" fill={accent} />
        </g>}

        {/* Composições exclusivas para as dez molduras de coleção. */}
        {theme === "dragon" && <g className="avatar-frame__dragon" stroke={accent} strokeWidth=".8" fill={metal}>
          <path d="M44 5L39-5l1 8-6-3 5 12 6 2 M56 5l5-10-1 8 6-3-5 12-6 2" />
          <path d="M43 2l7-4 7 4-2 7-5 5-5-5Z" />
          <path d="M45 4l3 2m4 0 3-2M50 9v3" stroke={palette.dark} strokeWidth="1" />
          <path d="M12 31l7-6 7 6-7 9-7-3Z M74 69l7-9 7 3v6l-7 6Z" />
          <path d="M15 30l4 4 5-4 M76 69l5-4 4 4" fill="none" strokeWidth=".5" />
          <path d="M4 46l6-3 M90 57l6-3" strokeWidth=".6" />
        </g>}
        {theme === "phoenix" && <g className="avatar-frame__phoenix" stroke={accent} strokeWidth=".7" fill={metal}>
          <path d="M18 76C4 69-1 52 8 35C7 46 11 49 17 51C7 40 11 25 24 18C18 28 17 38 24 43C13 44 9 52 16 63Z" />
          <path d="M82 76C96 69 101 52 92 35C93 46 89 49 83 51C93 40 89 25 76 18C82 28 83 38 76 43C87 44 91 52 84 63Z" />
          <path d="M12 63Q4 51 8 41 M15 41q-4-10 5-19 M88 63q8-12 4-22 M85 41q4-10-5-19" fill="none" strokeWidth=".5" />
          <path d="M50 0l4 8-4 7-4-7Z" /><path d="M50 4v6" strokeWidth=".5" />
          <path d="M19 79q4 12 18 15l-9-7 M81 79q-4 12-18 15l9-7" fill="none" stroke={palette.secondary} />
        </g>}
        {theme === "kitsune" && <g className="avatar-frame__kitsune" stroke="#fce0df" strokeWidth=".7" fill={paint} fillOpacity=".8">
          <path d="M12 17L13 3 24 13 30 25 19 29Z M88 17L87 3 76 13 70 25 81 29Z" />
          <path d="M15 10l2 13 8-1 M85 10l-2 13-8-1" fill={palette.dark} fillOpacity=".45" strokeWidth=".4" />
          <path d="M8 51q-8 15 6 27q-6-14 2-19 M92 51q8 15-6 27q6-14-2-19" fill={metal} />
          <path d="M14 72q-2 13 11 17 M86 72q2 13-11 17" fill="none" strokeWidth=".6" />
          <circle cx="11" cy="43" r="2.8" fill={metal} /><circle cx="89" cy="43" r="2.8" fill={metal} />
        </g>}
        {theme === "moonlit" && <g className="avatar-frame__moonlit" stroke={accent} strokeWidth=".7" fill={metal}>
          <path d="M17 20q-9 12 0 19q-13-2-13-13q0-9 10-13q-2 4 3 7Z M80 72q-9 12 0 19q-13-2-13-13q0-9 10-13q-2 4 3 7Z" />
          <g fill="#e7b9d4" stroke="#f7dfeb" strokeWidth=".5">
            <path d="M25 24q-7-6-3-8q5-1 3 8q5-7 8-3q1 5-8 3q7 4 3 7q-4 1-3-7q-5 6-7 2q-1-4 7-2Z M75 75q-7-6-3-8q5-1 3 8q5-7 8-3q1 5-8 3q7 4 3 7q-4 1-3-7q-5 6-7 2q-1-4 7-2Z" />
            <circle cx="77" cy="22" r="2" /><circle cx="22" cy="78" r="2" />
          </g>
          <path d="M25 24l-5-7m5 7 7-5m43 56 6-8" strokeWidth=".4" />
        </g>}
        {theme === "sakura" && <g className="avatar-frame__sakura" fill="#eeb6d2" stroke="#fce7f3" strokeWidth=".6">
          <path d="M18 24q-8-9 0-10q8 1 0 10q9-8 10 0q-2 8-10 0q8 10 0 11q-8-3 0-11q-10 6-11-2q2-7 11 2Z M79 72q-8-9 0-10q8 1 0 10q9-8 10 0q-2 8-10 0q8 10 0 11q-8-3 0-11q-10 6-11-2q2-7 11 2Z" />
          <path d="M18 20v8 M14 23l8 2 M79 68v8 M75 71l8 2" stroke="#bb739d" strokeWidth=".4" />
          <circle cx="18" cy="24" r="1.25" fill="#f9e7c0" /><circle cx="79" cy="72" r="1.25" fill="#f9e7c0" />
          <path d="M32 9q-5-3-4-6q7-1 4 6 M65 94q5 3 4 6q-7 1-4-6" fill={paint} />
        </g>}
        {theme === "phantom" && <g className="avatar-frame__phantom">
          <g fill="#d8ccec" stroke="#eee6f8" strokeWidth=".65">
            <path d="M13 11q-7 0-7 8v10l3-3 3 3 3-3 5 3V19q0-8-7-8Z M88 70q-7 0-7 8v10l3-3 3 3 3-3 5 3V78q0-8-7-8Z" />
          </g>
          <g fill="#635376"><ellipse cx="10.5" cy="19" rx=".8" ry="1.4" /><ellipse cx="15.5" cy="19" rx=".8" ry="1.4" /><ellipse cx="13" cy="23" rx=".7" ry="1" /><ellipse cx="85.5" cy="78" rx=".8" ry="1.4" /><ellipse cx="90.5" cy="78" rx=".8" ry="1.4" /></g>
          <g fill="#dc995f" stroke="#f6d9b1" strokeWidth=".7">
            <circle cx="79" cy="16" r="6.5" /><path d="M77 9l2-4 2 4" fill="#91a676" />
            <path d="M75 15l2 1 2-1 M80 15l2 1 2-1 M77 19q2 2 4 0" stroke="#633d30" strokeWidth=".8" />
          </g>
          <path d="M2 54q5-5 11 0 M87 46q5 5 11 0" stroke={palette.secondary} strokeWidth=".7" fill="none" className="avatar-frame__mist" />
        </g>}
        {/* Event frames: pumpkin, Christmas hat/lights and Easter egg. */}
        {theme === "halloween" && <g className="avatar-frame__pumpkin" transform="translate(72 13)">
          <path d="M-2 -7Q-8 -12 -5 -16Q1 -17 1 -10Q7 -16 11 -11Q13 -5 5 -4" fill="#65a30d" stroke="#bef264" strokeWidth="1.3" />
          <ellipse cx="0" cy="0" rx="10" ry="8" fill="#f97316" stroke="#fed7aa" strokeWidth="1.4" />
          <path d="M-7 -2l4 3 -4 3 M7 -2L3 1l4 3 M-3 6h6" stroke="#431407" strokeWidth="2" strokeLinecap="round" />
        </g>}
        {theme === "christmas" && <g className="avatar-frame__christmas" transform="translate(73 13)">
          <path d="M-10 1Q-8 -8 0 -10Q7 -9 10 1Z" fill="#dc2626" stroke="#fecaca" strokeWidth="1.3" />
          <circle cx="0" cy="-10" r="3" fill="#fff" /><path d="M-11 1H11" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
          <circle cx="-5" cy="5" r="2.2" fill="#ef4444" /><circle cx="2" cy="7" r="2.2" fill="#22c55e" /><circle cx="9" cy="6" r="2.2" fill="#facc15" />
        </g>}
        {theme === "easter" && <g className="avatar-frame__egg" transform="translate(73 13)">
          <ellipse cx="-3" cy="0" rx="4" ry="7" fill="#f9a8d4" stroke="#fdf2f8" strokeWidth="1" transform="rotate(-12 -3 0)" />
          <ellipse cx="4" cy="0" rx="4" ry="7" fill="#c4b5fd" stroke="#f5f3ff" strokeWidth="1" transform="rotate(12 4 0)" />
          <path d="M-7 0h8 M0 3h8" stroke="#fff" strokeWidth="1.4" />
        </g>}

        {/* The mascot travels slowly; counter rotation keeps its face upright. */}
        {isPet && <g className="avatar-frame__pet-orbit">
          <g transform="translate(50 7)">
            <g className="avatar-frame__pet-upright">
            {theme === "cat" ? <>
              <path d="M-8 -2L-8 -10L-2 -6L2 -6L8 -10L8 -2Q10 7 0 8Q-10 7 -8 -2Z" fill="#f9a8d4" stroke="#fff1f2" strokeWidth="1.4" />
              <path d="M-4 0h1 M3 0h1 M-2 4Q0 6 2 4" stroke="#701a75" strokeWidth="1.3" strokeLinecap="round" />
              <circle cx="-3" cy="-2" r="1" fill="#701a75" /><circle cx="3" cy="-2" r="1" fill="#701a75" />
            </> : theme === "kitsune" ? <>
              <path d="M-8-3L-8-10-2-5 2-5 8-10 8-3 5 5 0 8-5 5Z" fill="#fbd5ce" stroke="#fff1e8" strokeWidth="1" />
              <path d="M-7-2L0 6 7-2 4 4 0 8-4 4Z" fill="#fff7ed" stroke="none" />
              <path d="M-5 0l2 1 M3 1l2-1 M-1 4h2" stroke="#9f3e60" strokeWidth="1" />
            </> : <>
              <ellipse cx="-3" cy="-7" rx="3" ry="7" fill="#fbcfe8" stroke="#fff1f2" strokeWidth="1.1" transform="rotate(-15 -3 -7)" />
              <ellipse cx="4" cy="-7" rx="3" ry="7" fill="#fbcfe8" stroke="#fff1f2" strokeWidth="1.1" transform="rotate(15 4 -7)" />
              <circle cx="0" cy="0" r="7" fill="#fff7ed" stroke="#f9a8d4" strokeWidth="1.4" />
              <circle cx="-2.5" cy="-1" r="1" fill="#6b21a8" /><circle cx="2.5" cy="-1" r="1" fill="#6b21a8" />
              <path d="M-1 2l1 1 1-1" stroke="#ec4899" strokeWidth="1.2" strokeLinecap="round" />
              <circle cx="-7" cy="3" r="1.5" fill="#f9a8d4" /><circle cx="7" cy="3" r="1.5" fill="#f9a8d4" />
            </>}
            </g>
          </g>
        </g>}
          </>}
          {!compact && <FrameGuardian slug={slug} stage={stage} metal={metal} animated={detail} />}
          {canAnimate && (
            <FrameAccents
              theme={theme}
              slug={slug}
              motion={motion}
              radius={r + 0.6}
              compact={compact}
              limited={mode !== "full" || size < 80}
            />
          )}
        </g>
      </svg>
    </span>
  );
}
