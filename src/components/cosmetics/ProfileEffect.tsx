import { houseFor } from "@/lib/supreme";
import { SupremeAtmosphere } from "./SupremeArt";
import { useId, type CSSProperties } from "react";
import { usePerformance } from "@/components/PerformanceProvider";
import { cosmeticPalette, finiteArtNumber } from "@/lib/cosmetic-art";
import { useVisibleAnim, type CosmeticEffect } from "@/lib/cosmetics";
import {
  PROFILE_EFFECT_COLOR,
  isManhwaProfileStyle,
  isShinobiProfileStyle,
  profileEffectStyle,
} from "@/lib/profile-effects";
import { cn } from "@/lib/utils";
import { ShinobiProfileArtwork } from "./ShinobiProfileArtwork";
import { ManhwaProfileArtwork } from "./ManhwaProfileArtwork";
import { BallroomEffect } from "./BallroomEffect";
import "./profile-effects.css";

const stars = [[8, 18, 3], [27, 9, 2], [63, 12, 3], [83, 28, 2], [95, 62, 3], [76, 81, 2], [15, 88, 3], [4, 56, 2]] as const;

/** Decorative layer only. Keeps profile controls interactive. */
export function ProfileEffect({ slug, effect, color, compact = false, animation, className }: {
  slug?: string | null | undefined; effect?: CosmeticEffect | null | undefined; color?: string | undefined; compact?: boolean;
  animation?: string | null | undefined; className?: string | undefined;
}) {
  const id = "profile-art-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const { ref, pausedClass } = useVisibleAnim<HTMLDivElement>();
  const { reducedMotion, mode, ready, frameMotion } = usePerformance();
  const style = profileEffectStyle(effect?.style);
  if (!style) return null;
  const palette = cosmeticPalette(color || PROFILE_EFFECT_COLOR[style]);
  const limited = compact || mode !== "full";
  const still = !ready || reducedMotion || mode === "light" || animation === "none";
  const variables = {
    "--fx-tone": palette.base, "--fx-accent": palette.secondary, "--fx-light": palette.light,
    "--fx-speed": finiteArtNumber(effect?.speed, 1, .4, 1.4),
    "--fx-size": finiteArtNumber(effect?.size, 1, .7, 1.2),
    opacity: finiteArtNumber(effect?.intensity, .85, .35, 1),
  } as CSSProperties;
  const gradient = `url(#${id}-color)`;
  const glow = `url(#${id}-glow)`;

  const house = houseFor(slug, "effect");
  const artworkProps = { id, palette, limited, compact, still };
  let artwork = null;
  if (style === "butterflies") {
    artwork = <BallroomEffect id={id} limited={limited} />;
  } else if (isShinobiProfileStyle(style)) {
    artwork = <ShinobiProfileArtwork variant={style} {...artworkProps} />;
  } else if (isManhwaProfileStyle(style)) {
    artwork = <ManhwaProfileArtwork variant={style} {...artworkProps} />;
  }

  return <div ref={ref} aria-hidden="true" data-profile-effect={style} data-effect-static={still || undefined}
    className={cn("profile-effects", `profile-effects--${style}`, compact && "profile-effects--compact", limited && "profile-effects--light", still && "profile-effects--still", pausedClass, className)} style={variables}>
    {house && <SupremeAtmosphere house={house} active={!still && frameMotion !== "off"} compact={limited} />}
    {artwork ?? (
    <svg className="profile-effects__scene" viewBox="0 0 640 320" preserveAspectRatio="none" fill="none">
      <defs>
        <linearGradient id={`${id}-color`} x1="0" y1="0" x2="1" y2="1">
          {palette.stops.map((stop, index) => <stop key={`${stop}-${index}`} offset={`${index / (palette.stops.length - 1) * 100}%`} stopColor={stop} />)}
        </linearGradient>
        <radialGradient id={`${id}-glow`}>
          <stop stopColor={palette.base} stopOpacity=".26" /><stop offset="1" stopColor={palette.base} stopOpacity="0" />
        </radialGradient>
      </defs>
      {style === "aurora" && <>
        <ellipse cx="535" cy="70" rx="230" ry="155" fill={glow} />
        <g className="profile-effects__ribbon">
          <path d="M-40 104C112-24 178 124 344 51S583 67 692-12" stroke={gradient} strokeWidth="20" opacity=".1" />
          <path d="M-40 104C112-24 178 124 344 51S583 67 692-12" stroke={gradient} strokeWidth="2.5" opacity=".8" />
          <path d="M-40 110C112-18 178 130 344 57S583 73 692-6" stroke={palette.light} strokeWidth=".7" opacity=".6" />
        </g>
        <g className="profile-effects__ribbon profile-effects__ribbon--second">
          <path d="M287 342C423 208 526 353 697 200" stroke={gradient} strokeWidth="26" opacity=".1" />
          <path d="M287 342C423 208 526 353 697 200" stroke={gradient} strokeWidth="1.4" opacity=".65" />
          <path d="M306 350C442 216 545 361 716 208" stroke={palette.light} strokeWidth=".6" opacity=".4" />
        </g>
      </>}
      {style === "starfall" && <>
        <ellipse cx="570" cy="40" rx="200" ry="160" fill={glow} />
        <g stroke={gradient} opacity=".3"><path d="M404-15C293 137 458 254 652 127" /><path d="M426-15C315 126 467 231 660 105" strokeWidth=".5" /></g>
        <g className="profile-effects__constellation" stroke={palette.secondary} strokeWidth=".7" opacity=".5">
          <path d="M452 33L511 51 562 22 595 76 627 51" /><path d="M18 262L49 287 112 270" />
          {[ [452,33], [511,51], [562,22], [595,76], [627,51], [18,262], [49,287], [112,270] ].map(([x,y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1.5 : 2.5} fill={palette.light} stroke="none" />)}
        </g>
      </>}
      {style === "eclipse" && <>
        <ellipse cx="572" cy="36" rx="190" ry="180" fill={glow} />
        <g stroke={gradient} strokeWidth=".8" opacity=".45"><path d="M404 0H618V184M420 0H630V166" /><path d="M0 271H91L121 302H231" /><path d="M0 282H84L115 313H231" /></g>
        <path d="M591 192l4 8 8 4-8 4-4 8-4-8-8-4 8-4ZM77 295l3 6 6 3-6 3-3 6-3-6-6-3 6-3Z" fill={palette.secondary} opacity=".65" />
      </>}
      {style === "embers" && <>
        <ellipse cx="610" cy="320" rx="245" ry="170" fill={glow} />
        <g className="profile-effects__ember-veil" fill={gradient}>
          <path d="M438 320C506 293 462 250 528 227C501 268 572 262 558 210C618 248 599 291 662 264V320Z" opacity=".12" />
          <path d="M492 321C549 282 513 247 565 208C548 250 600 272 618 222C633 282 610 293 663 302" fill="none" stroke={palette.secondary} strokeWidth="1.1" opacity=".65" />
          <path d="M-18 320C26 293 10 256 49 232C24 275 83 272 96 320" opacity=".14" />
        </g>
        <path d="M530 283l8 10 11-23 11 23 8-10-4 21h-30Z" stroke={palette.light} strokeWidth="1.2" opacity=".55" />
      </>}
      {style === "prism" && <>
        <ellipse cx="589" cy="156" rx="185" ry="180" fill={glow} />
        <g className="profile-effects__crystal" stroke={gradient} strokeWidth="1">
          <path d="M562 14L606 74 576 168 531 109Z" fill={gradient} fillOpacity=".12" />
          <path d="M562 14L571 84 576 168M531 109L571 84 606 74" opacity=".8" />
          <path d="M562 14L571 84 531 109Z" fill={palette.light} fillOpacity=".1" />
          <path d="M606 74L571 84 576 168Z" fill={palette.secondary} fillOpacity=".2" />
        </g>
        <g className="profile-effects__crystal profile-effects__crystal--second" stroke={gradient} strokeWidth=".7">
          <path d="M616 172L642 207 625 276 596 229Z" fill={gradient} fillOpacity=".16" /><path d="M616 172L619 223 625 276M596 229L619 223 642 207" />
          <path d="M31 235L55 267 35 312 13 276Z" fill={gradient} fillOpacity=".1" /><path d="M31 235L34 276 35 312M13 276H34L55 267" />
        </g>
        <path d="M441 304H564L587 284H640M456 312H567L590 293H640" stroke={gradient} strokeWidth=".6" opacity=".45" />
      </>}
      {style === "sakura" && <>
        <ellipse cx="601" cy="36" rx="175" ry="140" fill={glow} />
        <g stroke={palette.base} strokeLinecap="round" opacity=".8"><path d="M652-5C623 41 565 28 503 86" strokeWidth="2.2" /><path d="M603 35Q589 69 561 87M576 42Q551 20 529 18M550 56Q537 39 512 43" strokeWidth="1.1" /><path d="M-9 307Q41 290 62 263M33 291Q34 268 22 256" strokeWidth="1.3" /></g>
        {[[531,20,1],[573,64,.8],[513,80,.85],[615,32,.7],[62,266,.7],[23,257,.55]].slice(0, limited ? 4 : 6).map(([x,y,scale], index) => <g key={index} transform={`translate(${x} ${y}) scale(${scale})`}>
          {[0,72,144,216,288].map(angle => <path key={angle} d="M0 0C-12-7-10-20-4-19L0-15 4-19C10-20 12-7 0 0Z" transform={`rotate(${angle})`} fill={index % 2 ? palette.secondary : palette.base} fillOpacity=".75" stroke={palette.light} strokeOpacity=".5" strokeWidth=".5" />)}
          <circle r="2" fill={palette.light} />
        </g>)}
      </>}
    </svg>
    )}
    {style === "eclipse" && <div className="profile-effects__eclipse"><span className="profile-effects__corona" /><span className="profile-effects__moon" /><span className="profile-effects__eclipse-orbit" /></div>}
    {(style === "aurora" || style === "starfall") && stars.slice(0, limited ? 4 : 8).map(([x,y,size], index) => <span key={index} className="profile-effects__star" style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, animationDelay: `${-index * 1.8}s` }} />)}
    {style === "starfall" && [0,1,2].slice(0, limited ? 1 : 3).map(index => <span key={index} className="profile-effects__meteor" style={{ right: `${index * 14 + 5}%`, top: `${index * 8 + 12}%`, animationDelay: `${-index * 4.2}s` }} />)}
    {style === "embers" && Array.from({ length: limited ? 3 : 7 }, (_, index) => <span key={index} className="profile-effects__ember" style={{ right: `${index * 5 + 4}%`, bottom: `${index % 3 * 8}%`, animationDelay: `${-index * 1.6}s` }} />)}
    {style === "sakura" && Array.from({ length: limited ? 3 : 6 }, (_, index) => <svg key={index} viewBox="0 0 20 24" className="profile-effects__petal" style={{ right: `${index * 7 + 4}%`, top: `${index % 3 * 21 + 4}%`, animationDelay: `${-index * 2.9}s` }}><path d="M3 3C12-4 23 6 15 19L10 23 8 18C1 14-3 9 3 3Z" fill={index % 2 ? palette.base : palette.secondary} /></svg>)}
  </div>;
}
