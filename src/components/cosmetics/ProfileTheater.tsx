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
            <stop stopColor="var(--reader-ink)" stopOpacity=".12" />
            <stop offset=".73" stopColor="var(--reader-ink)" stopOpacity=".56" />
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
export function ProfileTheater({ item }: { item: EquippedItem }) {
  const { ready, reducedMotion, mode } = usePerformance();
  const [paused, setPaused] = useState(false);
  const [open, setOpen] = useState(false);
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
      <ProfileEffect
        slug={item.slug}
        effect={item.effect}
        color={item.preview}
        animation={paused || open ? "none" : item.animation}
        className="profile-effects--profile"
      />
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
