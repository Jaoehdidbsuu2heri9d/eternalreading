import { useId, useMemo, type CSSProperties, type ReactNode } from "react";

import { usePerformance } from "@/components/PerformanceProvider";
import { cosmeticGeometry, cosmeticMotion, cosmeticPalette, finiteArtNumber } from "@/lib/cosmetic-art";
import { useVisibleAnim, type CosmeticEffect } from "@/lib/cosmetics";
import { cn } from "@/lib/utils";
import "./avatar-effects.css";

/** Gerador determinístico (mesmo desenho no servidor e no navegador). */
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

/** Caminho fechado "quebrado" ao redor de um círculo, para raios. */
function boltPath(cx: number, r: number, jitter: number, seed: number, steps = 28) {
  const rand = rng(seed);
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const rr = r + (i === steps ? 0 : (rand() - 0.5) * 2 * jitter);
    const x = cx + Math.cos(a) * rr, y = cx + Math.sin(a) * rr;
    d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d + "Z";
}

/**
 * Borda animada que acompanha o formato redondo do avatar.
 * Feita com SVG + CSS (sem imagem parada), leve, pausa fora da tela e respeita "menos movimento".
 */
export function AuraEffect({ effect, color, avatarSize, animation }: {
  effect: CosmeticEffect; color: string; avatarSize: number; animation?: string | null;
}) {
  const id = "avatar-aura-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const { ref, pausedClass } = useVisibleAnim<HTMLSpanElement>();
  const { ready, mode, hidden, reducedMotion } = usePerformance();
  const geometry = cosmeticGeometry(avatarSize);
  const { outer, compact, rimRadius: r, portraitRadius, pad } = geometry;
  const intensity = finiteArtNumber(effect.intensity, 1, .4, 1.5);
  const speed = finiteArtNumber(effect.speed, 1, .3, 3);
  const scale = finiteArtNumber(effect.size, 1, .6, 1.6);
  const palette = cosmeticPalette(color);
  const raw = effect.style ?? "aura";
  const style = ["lightning", "electric", "neon", "orbit", "fire", "ice", "galaxy", "magic", "dark"].includes(raw) ? raw : "aura";
  const motion = cosmeticMotion(animation, "drift");
  const canAnimate = ready && mode !== "light" && !hidden && !reducedMotion && !compact && motion !== "none";
  const detailed = !compact && mode === "full";
  const orbit = r + 3.6 * scale;
  const paint = `url(#${id}-color)`;
  const bevel = `url(#${id}-bevel)`;
  const bolts = useMemo(() => [17, 41].map((seed, i) => boltPath(50, r + (2 + i * 2) * scale, .9 * scale, seed, detailed ? 48 : 24)), [r, scale, detailed]);

  let body: ReactNode;
  switch (style) {
    case "lightning":
      body = (
        <g className="avatar-aura__lightning" strokeLinejoin="round">
          <path d={bolts[0]} stroke={paint} strokeWidth=".8" opacity=".5" />
          <path d={bolts[1]} stroke={palette.light} strokeWidth="1.15" pathLength="100" strokeDasharray="17 5 3 75" className="avatar-effect__trace" />
          {!compact && <path d="M20 21l-4 7 4-1-3 8 M80 70l4-7-4 1 3-8" stroke={palette.secondary} strokeWidth="1.25" />}
        </g>
      );
      break;
    case "electric":
      body = (
        <g className="avatar-aura__circuit" stroke={paint} strokeWidth=".9" strokeLinejoin="round">
          <circle cx="50" cy="50" r={orbit} pathLength="100" strokeDasharray="19 6" opacity=".65" transform="rotate(-45 50 50)" />
          {!compact && [0, 90, 180, 270].map((angle) => <g key={angle} transform={`rotate(${angle} 50 50)`}>
            <path d={`M44 ${50 - orbit}h-3l-3-3h-5`} />
            <rect x="31.7" y={46 - orbit} width="2" height="2" rx=".3" fill={palette.dark} stroke={palette.light} strokeWidth=".6" />
            <circle cx="50" cy={50 - orbit} r="1.2" fill={palette.light} stroke="none" />
          </g>)}
          <circle cx="50" cy="50" r={orbit} pathLength="100" strokeDasharray="5 95" stroke={palette.light} strokeWidth="1.7" className="avatar-effect__trace" />
        </g>
      );
      break;
    case "neon":
      body = (
        <g className="avatar-aura__neon">
          <circle cx="50" cy="50" r={r + 2.4} stroke={paint} strokeWidth="3.2" opacity=".12" />
          <circle cx="50" cy="50" r={r + 2.4} stroke={paint} strokeWidth=".9" />
          <circle cx="50" cy="50" r={r + 2.4} stroke={palette.light} strokeWidth="1.45" pathLength="100" strokeDasharray="15 85" transform="rotate(-110 50 50)" className="avatar-effect__trace" />
          {!compact && <circle cx="50" cy="50" r={orbit + 1.4} stroke={palette.secondary} strokeWidth=".4" pathLength="100" strokeDasharray="31 19" opacity=".6" transform="rotate(25 50 50)" />}
        </g>
      );
      break;
    case "orbit":
      body = (
        <g className="avatar-aura__orbit">
          <circle cx="50" cy="50" r={orbit} stroke={paint} strokeWidth=".45" opacity=".5" />
          <g className="avatar-effect__orbit">
            <circle cx="50" cy="50" r={orbit} stroke={paint} strokeWidth="1.3" pathLength="100" strokeDasharray="9 91" transform="rotate(-122 50 50)" />
            <circle cx="50" cy={50 - orbit} r={compact ? 1.65 : 2.3} fill={bevel} stroke={palette.light} strokeWidth=".5" />
            {!compact && <circle cx="50" cy={50 + orbit} r="1.2" fill={palette.secondary} />}
          </g>
          {detailed && <path d="M83 22h4 M85 20v4" stroke={palette.light} strokeWidth=".6" />}
        </g>
      );
      break;
    case "fire":
      body = (
        <g className="avatar-aura__embers" fill={paint} stroke={palette.secondary} strokeWidth=".6">
          {(compact ? [-40, 140] : [-42, 48, 138, 228]).map((angle, i) => <g key={angle} transform={`rotate(${angle} 50 50) translate(50 ${50 - r}) scale(${scale})`}>
            <path d="M-7 0C-9-3-5-5-4-10C-3-7 1-6 0-3C3-4 4-7 4-9C8-4 7 0 3 2Z" fillOpacity=".62" />
            <path d="M-3 0Q-3-4-1-6Q0-3 3-2" fill="none" stroke={palette.light} strokeWidth=".65" className="avatar-effect__glint" style={{ animationDelay: `${-i * 2}s` }} />
          </g>)}
          {detailed && <g fill={palette.light} stroke="none"><circle cx="19" cy="19" r=".7" /><circle cx="79" cy="82" r=".65" /></g>}
        </g>
      );
      break;
    case "ice":
      body = (
        <g className="avatar-aura__crystals" stroke={palette.light} strokeWidth=".55">
          {(compact ? [0, 180] : detailed ? [0, 60, 120, 180, 240, 300] : [0, 90, 180, 270]).map((angle, i) => <g key={angle} transform={`rotate(${angle} 50 50) translate(50 ${50 - r}) scale(${scale})`}>
            <path d={`M-3 0L-2-5 0-${compact ? 7 : 10} 3-4 3 0 0 2Z`} fill={paint} fillOpacity=".62" />
            <path d={`M0 2V-${compact ? 7 : 10}L3-4Z`} fill={palette.light} fillOpacity=".25" stroke="none" />
            <path d="M-2-5L0-3 3-4" strokeWidth=".45" />
            {detailed && i % 2 === 0 && <path d="M-5-7h2 M-4-8v2" className="avatar-effect__glint" style={{ animationDelay: `${-i * 1.5}s` }} />}
          </g>)}
        </g>
      );
      break;
    case "galaxy":
      body = (
        <g className="avatar-aura__galaxy">
          <circle cx="50" cy="50" r={orbit} stroke={paint} strokeWidth="4" pathLength="100" strokeDasharray="22 28" opacity=".12" transform="rotate(-130 50 50)" />
          <ellipse cx="50" cy="50" rx="48" ry="31" transform="rotate(-32 50 50)" stroke={paint} strokeWidth=".65" opacity=".7" />
          <g className="avatar-effect__orbit">
            <circle cx="50" cy="50" r={orbit} stroke={palette.light} strokeWidth=".8" pathLength="100" strokeDasharray="6 94" transform="rotate(50 50 50)" />
            <circle cx={50 + orbit * .55} cy={50 + orbit * .835} r="1.7" fill={bevel} />
          </g>
          {!compact && <g stroke={palette.light} strokeWidth=".5">
            <path d="M19 22l9-10 10-5 M82 75l-8 12-10 5" opacity=".5" />
            <path d="M18 22h3m-1.5-1.5v3 M27 12h3m-1.5-1.5v3 M37 7h3m-1.5-1.5v3 M81 75h3m-1.5-1.5v3 M73 87h3m-1.5-1.5v3" />
          </g>}
        </g>
      );
      break;
    case "magic":
      body = (
        <g className="avatar-aura__sigil" stroke={paint} strokeWidth=".65">
          <circle cx="50" cy="50" r={orbit + 2} strokeDasharray=".6 3.5" opacity=".7" />
          {!compact && <circle cx="50" cy="50" r={orbit} strokeWidth=".4" opacity=".65" />}
          {(compact ? [45, 225] : [0, 45, 90, 135, 180, 225, 270, 315]).map((angle, i) => <g key={angle} transform={`rotate(${angle} 50 50) translate(50 ${50 - orbit})`}>
            <path d={i % 2 ? "M-1.7-1L0-3 1.7-1 0 1Z" : "M-2-2L0-5 2-2 0 2Z"} fill={palette.dark} stroke={palette.light} />
          </g>)}
          <circle cx="50" cy="50" r={orbit + 2} pathLength="100" strokeDasharray="12 88" stroke={palette.light} strokeWidth=".8" className="avatar-effect__trace" />
        </g>
      );
      break;
    case "dark":
      body = (
        <g className="avatar-aura__eclipse">
          <circle cx="50" cy="50" r={r + 2.2 * scale} stroke={palette.dark} strokeWidth="4" />
          <circle cx="50" cy="50" r={r + 4 * scale} stroke={paint} strokeWidth=".6" pathLength="100" strokeDasharray="38 12" transform="rotate(-120 50 50)" />
          <circle cx="50" cy="50" r={r + 2.2 * scale} stroke={palette.light} strokeWidth=".9" pathLength="100" strokeDasharray="22 78" transform="rotate(-132 50 50)" className="avatar-effect__trace" />
          {!compact && <g fill={palette.dark} stroke={palette.secondary} strokeWidth=".5"><path d="M50 1l2 6-2 3-2-3Z M50 90l2 3-2 6-2-6Z" /></g>}
        </g>
      );
      break;
    default:
      body = (
        <g className="avatar-aura__silk">
          <circle cx="50" cy="50" r={r + 2.8 * scale} stroke={paint} strokeWidth="3.4" pathLength="100" strokeDasharray="32 18" transform="rotate(-135 50 50)" opacity=".22" />
          <circle cx="50" cy="50" r={r + 3.9 * scale} stroke={paint} strokeWidth=".6" pathLength="100" strokeDasharray="30 20" transform="rotate(-132 50 50)" />
          <circle cx="50" cy="50" r={r + 2.5 * scale} stroke={palette.light} strokeWidth="1" pathLength="100" strokeDasharray="14 86" className="avatar-effect__trace" transform="rotate(-120 50 50)" />
        </g>
      );
  }

  return (
    <span ref={ref} aria-hidden="true" className={cn("eternal-aura avatar-aura pointer-events-none absolute", pausedClass)}
      data-style={style} data-animation={motion} data-motion={canAnimate ? "active" : "static"} data-detail={compact ? "compact" : "full"}
      style={{ width: outer, height: outer, left: -pad, top: -pad, "--avatar-cycle": `${Math.max(14, 30 / speed)}s`, "--avatar-glint": `${Math.max(8, 12 / speed)}s` } as CSSProperties}>
      <svg viewBox="0 0 100 100" className="avatar-effect__canvas" fill="none" strokeLinecap="round">
        <defs>
          <linearGradient id={`${id}-color`} x1="12%" y1="0%" x2="88%" y2="100%">
            {palette.stops.map((stop, i) => <stop key={i} offset={`${i * 100 / (palette.stops.length - 1)}%`} stopColor={stop} />)}
          </linearGradient>
          <linearGradient id={`${id}-bevel`} x1="0" y1="0" x2="1" y2="1">
            <stop stopColor={palette.light} /><stop offset=".43" stopColor={palette.secondary} /><stop offset="1" stopColor={palette.dark} />
          </linearGradient>
          <mask id={`${id}-portrait`} maskUnits="userSpaceOnUse" x="-15" y="-15" width="130" height="130" style={{ maskType: "luminance" }}>
            <rect x="-15" y="-15" width="130" height="130" fill="white" />
            <circle cx="50" cy="50" r={portraitRadius + .05} fill="black" />
          </mask>
        </defs>
        <g mask={`url(#${id}-portrait)`}>
          <circle cx="50" cy="50" r={r} stroke={palette.dark} strokeWidth="2.1" />
          <circle cx="50" cy="50" r={r} stroke={paint} strokeWidth="1.15" />
          <circle cx="50" cy="50" r={r - .5} stroke={palette.light} strokeWidth=".35" opacity=".5" />
          <g opacity={.6 + intensity * .24}>{body}</g>
        </g>
      </svg>
    </span>
  );
}
