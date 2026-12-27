import type { CSSProperties } from "react";
import { usePerformance } from "@/components/PerformanceProvider";
import type { PublicEventTheme } from "@/hooks/useGlobalEventTheme";
import { eventParticleCount } from "@/lib/performance";
import { EventMotif } from "./EventMotif";

const colors: Record<string, string[]> = {
  snow: ["#fff", "#e2f6ff", "#fff"],
  bats: ["#291531", "#100c20", "#33103b"],
  petals: ["#ffcddd", "#ff80a9", "#ffe5ea"],
  flowers: ["#ffb8d0", "#fff3cd", "#e7c2ff"],
  embers: ["#fb7c28", "#ffd45c", "#e04b16"],
  lanterns: ["#ff8938", "#fd5634"],
  confetti: ["#ffd450", "#55eee3", "#ff628f", "#b190ff"],
  ribbons: ["#ff628f", "#55eee3", "#ffd450"],
  fireworks: ["#ffdc73", "#85e1ff", "#fc839f", "#fff"],
  hearts: ["#fb668b", "#ffb8cc", "#ee4567"],
};

// Spread the first few particles across the whole view even in light mode.
// Negative delays start each layer already in flight and stay stable on refetch.
function particleStyle(kind: string, index: number) {
  const palette = colors[kind];
  const depth = ((index * 43 + 63) % 100) / 100;
  const period = kind === "fireworks" ? 5 : kind === "stars" || kind === "sparkles" ? 6 : 21;
  const duration = period * (1.18 - depth * 0.54);
  const size = kind === "snow" && index % 3 !== 0 ? 4 + depth * 5 : 14 + depth * 12;
  return {
    "--x": `${(index * 61 + 23) % 100}%`,
    "--y": `${((index * 37 + 9) % 82) + 6}%`,
    "--drift": (index % 2 ? -1 : 1) * (14 + depth * 34) + "px",
    "--spin": (index % 2 ? -1 : 1) * (160 + depth * 220) + "deg",
    "--size": size + "px",
    "--time": duration + "s",
    "--delay": -duration * (((index * 47 + 35) % 103) / 103) + "s",
    "--depth": 0.45 + depth * 0.55,
    color: palette ? palette[index % palette.length] : index % 2 ? "#fff" : "var(--event-accent)",
  } as CSSProperties;
}

export function EventAtmosphere({ theme }: { theme: PublicEventTheme }) {
  const { mode, ready, hidden, device, reducedMotion } = usePerformance();
  const kind = theme.decoration;
  const density = device.mobile && mode === "full" ? "balanced" : mode;
  const count = ready && !hidden ? eventParticleCount(theme.effects_intensity, density, reducedMotion) : 0;
  if (!theme.animations_enabled || !count || kind === "none") return null;
  const total = kind === "fireworks" ? Math.ceil(count / 4) : count;
  return (
    <div className="event-atmosphere" data-event-decoration={kind} aria-hidden="true">
      {Array.from({ length: total }, (_, index) => {
        const dot = (kind === "snow" || kind === "embers") && index % 3 !== 0;
        return (
          <span
            className="event-atmosphere__particle"
            key={index}
            style={particleStyle(kind, index)}
          >
            {dot ? (
              <i className="event-dust" />
            ) : (
              <svg viewBox="-12 -12 24 24">
                <EventMotif kind={kind} />
              </svg>
            )}
          </span>
        );
      })}
    </div>
  );
}
