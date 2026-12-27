import { useId, useState } from "react";
import { Expand, Pause, Play, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { usePerformance } from "@/components/PerformanceProvider";
import { useNearViewport } from "@/hooks/use-near-viewport";
import { useVisibleAnim } from "@/lib/cosmetics";
import type { EquippedItem } from "@/lib/media";
import { ProfileEffect } from "./ProfileEffect";
import "./profile-theater.css";

/** A theme-aware night landscape for readers without a custom banner. */
export function ReaderSky() {
  const { ref, pausedClass } = useVisibleAnim<HTMLDivElement>();
  const id = "sky" + useId().replace(/[^a-z0-9]/gi, "");
  return (
    <div ref={ref} className={`reader-sky ${pausedClass}`} aria-hidden>
      <svg fill="none" viewBox="0 0 1440 360" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#1c1842" />
            <stop offset=".56" stopColor="var(--reader-ink)" stopOpacity=".64" />
            <stop offset=".77" stopColor="#ffbc96" stopOpacity=".88" />
            <stop offset="1" stopColor="#0b0918" />
          </linearGradient>
          <radialGradient id={id + "m"}>
            <stop stopColor="#fff3cc" stopOpacity=".72" />
            <stop offset=".34" stopColor="var(--reader-ink)" stopOpacity=".4" />
            <stop offset="1" stopColor="var(--reader-ink)" stopOpacity="0" />
          </radialGradient>
          <pattern id={id + "s"} width="280" height="190" patternUnits="userSpaceOnUse">
            <path
              stroke="#fff9ed"
              strokeWidth="2"
              strokeLinecap="round"
              d="M12 26h.1M116 131h.1M223 54h.1M182 18h.1M63 96h.1M243 178h.1M137 66h.1"
            />
            <path fill="#ffe2b6" d="m83 49 1 5 5 1-5 1-1 5-1-5-5-1 5-1Z" />
          </pattern>
          <g id={id + "tower"}>
            <path fill="#15112d" d="M-12 0v-80l-4-5h4L0-137l12 52h4l-4 5V0Z" />
            <path fill="#2d2045" d="M0-137l12 52H0ZM0-79h11V0H0Z" />
            <path stroke="#ffd8a3" strokeWidth="2.5" d="M-6-73v11m7-11v11m6-11v11M-6-50v6m7-6v6M0-139v-6" />
          </g>
        </defs>
        <path fill={`url(#${id})`} d="M0 0h1440v360H0Z" />
        <path fill={`url(#${id}s)`} opacity=".65" d="M0 0h1440v360H0Z" />
        <circle cx="795" cy="152" r="275" fill={`url(#${id}m)`} />
        <g className="reader-sky-comet">
          <path fill="#fff1d7" d="M611 119 740 35 617 119Z" />
          <circle cx="614" cy="118" r="2.3" fill="#fff" />
        </g>
        <circle cx="795" cy="152" r="66" fill="#fff3d5" />
        <circle cx="810" cy="143" r="64" fill="#131020" />
        <g stroke="#ffe8bd" opacity=".53">
          <circle cx="795" cy="152" r="83" />
          <circle
            className="reader-sky-orbit"
            cx="795"
            cy="152"
            r="101"
            strokeDasharray="1 9"
            strokeWidth="2"
          />
          <ellipse cx="795" cy="152" rx="235" ry="41" transform="rotate(-12 795 152)" />
        </g>
        <g fill="#f9e4cc">
          <path d="M434 96l1.8 9 9 2-9 2-1.8 9-2-9-9-2 9-2ZM956 42l2 9 9 2-9 2-2 9-2-9-9-2 9-2Z" />
          <path d="M980 139q9-6 15 0 6-9 15-9-11 4-14 13-8-6-16-4Zm27-17q6-4 11 0 4-6 11-5-8 2-11 8-6-4-11-3Z" />
        </g>
        <g transform="translate(588 252)">
          <path fill="#211735" d="M-188 20-50-65 6-62 37-48 151 33Z" />
          <use href={`#${id}tower`} transform="translate(-49 -32) scale(.69)" />
          <use href={`#${id}tower`} transform="translate(19 -31) scale(.97)" />
          <use href={`#${id}tower`} transform="translate(-16 -24) scale(1.22)" />
          <path fill="#100f25" d="M-55 0v-64l33-28 42 19 30 24V0Z" />
          <use href={`#${id}tower`} transform="translate(-41) scale(.77)" />
          <use href={`#${id}tower`} transform="translate(42) scale(.8)" />
          <path stroke="#ffcf91" strokeWidth="3" d="M-21-65v10m8-10v10m8-10v10m14 2v8m8-8v8" />
        </g>
        <path
          fill="#19152c"
          fillOpacity=".72"
          d="M0 170 134 106 219 158 270 141 377 223 422 200 508 229 550 211 581 230 644 218 725 259 814 233 897 256 967 178 999 198 1102 119 1190 181 1248 137 1290 157 1440 92V360H0Z"
        />
        <path
          fill="#0e0d1d"
          d="M0 108 80 146 118 144 172 204 276 191 382 238 459 219 513 255 563 251 622 289 851 282 924 233 1058 218 1122 181 1207 200 1286 169 1326 177 1440 125V360H0Z"
        />
        <g fill="var(--reader-ink)" opacity=".48">
          <path d="M0 108 118 144 98 156 176 207 79 157ZM1440 125 1326 177 1286 169 1302 185 1186 210 1314 190Z" />
        </g>
      </svg>
    </div>
  );
}
export function ProfileTheater({ item, compact = false, suspended = false }: {
  item: EquippedItem;
  compact?: boolean;
  suspended?: boolean;
}) {
  const { ready, reducedMotion, mode } = usePerformance();
  const [paused, setPaused] = useState(false);
  const [open, setOpen] = useState(false);
  const { ref: artRef, near } = useNearViewport<HTMLDivElement>("80px", false, compact);
  const still = !ready || reducedMotion || mode === "light" || item.animation === "none";
  const motionControl = !still && (
    <button
      className="profile-view-button"
      type="button"
      aria-label={paused ? "Reproduzir efeito" : "Pausar efeito"}
      onClick={() => setPaused(!paused)}
    >
      {paused ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}
      {paused ? "Reproduzir" : "Pausar"}
    </button>
  );
  return (
    <>
      <div ref={artRef} className={compact ? "reader-cinema reader-mobile-art" : "contents"}>
        {near && !suspended && !open && (
          <ProfileEffect
            compact={compact}
            slug={item.slug}
            effect={item.effect}
            color={item.preview}
            animation={paused ? "none" : item.animation}
            className="profile-effects--profile"
          />
        )}
      </div>
      <div className="reader-controls">
        <span>
          <Sparkles size={15} aria-hidden />
          {item.name}
        </span>
        <div className="flex items-center gap-1">
          {motionControl}
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger className="profile-view-button">
              <Expand size={15} aria-hidden />
              Ampliar
            </DialogTrigger>
            <DialogContent className="reader-theater max-w-3xl overflow-hidden rounded-2xl p-0">
              <div className="reader-cinema">
                <ProfileEffect
                  compact={compact}
                  slug={item.slug}
                  effect={item.effect}
                  color={item.preview}
                  animation={paused ? "none" : item.animation}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-4">
                <div>
                  <DialogTitle>{item.name}</DialogTitle>
                  <DialogDescription>
                    {still ? "Efeito de perfil · Movimento reduzido" : "Efeito de perfil"}
                  </DialogDescription>
                </div>
                {motionControl}
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </>
  );
}
