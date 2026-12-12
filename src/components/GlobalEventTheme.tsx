import { useEffect, type CSSProperties, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { usePerformance } from "@/components/PerformanceProvider";
import { eventParticleCount } from "@/lib/performance";
import { useGlobalEventTheme, type PublicEventTheme } from "@/hooks/useGlobalEventTheme";

const DEFAULT_EVENT_GLYPHS = ["✧", "✦", "✧"];
const EVENT_GLYPHS: Record<string, string[]> = {
  snow: ["❄", "✧", "·"], petals: ["✿", "❀", "✧"], flowers: ["✿", "❀", "✦"],
  sparkles: ["✧", "✦", "✧"], stars: ["✦", "✧", "⋆"], hearts: ["♡", "♥", "✧"],
  confetti: ["◆", "✦", "●", "✧"], fireworks: ["✦", "✧", "✺"], bats: ["✦", "·", "✧"],
  embers: ["•", "✦", "·"], aurora: ["✧", "⋆", "·"], lanterns: ["◇", "✧", "·"], ribbons: ["〰", "✧", "·"],
};
const PARTICLES = Array.from({ length: 24 }, (_, index) => ({
  left: String((index * 47 + 9) % 100) + "%",
  delay: "-" + ((index * 1.73) % 21) + "s",
  duration: (15 + ((index * 7) % 13)) + "s",
  size: (10 + ((index * 5) % 11)) + "px",
}));

function EventAtmosphere({ theme }: { theme: PublicEventTheme }) {
  const glyphs: string[] = EVENT_GLYPHS[theme.decoration] ?? DEFAULT_EVENT_GLYPHS;
  const { mode, ready, reducedMotion } = usePerformance();
  const count = ready ? eventParticleCount(theme.effects_intensity, mode, reducedMotion) : 0;
  if (!theme.animations_enabled || count === 0 || theme.decoration === "none") return null;
  return (
    <div className="event-atmosphere" aria-hidden="true">
      {PARTICLES.slice(0, count).map((particle, index) => (
        <span key={index} className="event-atmosphere__particle"
          style={{ left: particle.left, animationDelay: particle.delay, animationDuration: particle.duration, fontSize: particle.size } as CSSProperties}>
          {glyphs[index % glyphs.length]}
        </span>
      ))}
    </div>
  );
}

function EventAnnouncement({ theme }: { theme: PublicEventTheme }) {
  const bannerUrl = theme.banner_url?.startsWith("https://") ? theme.banner_url : null;
  const brandName = theme.brand_name?.trim() || "Eternal";
  return (
    <section aria-label={"Evento " + theme.name}
      className={"event-announcement " + (bannerUrl ? "event-announcement--banner" : "")}
      style={{ background: "linear-gradient(100deg, " + theme.secondary_color + ", " + theme.primary_color + ")", borderColor: theme.accent_color + "55" }}>
      {bannerUrl ? <img src={bannerUrl} alt="" aria-hidden="true" className="event-announcement__image" loading="lazy" decoding="async" referrerPolicy="no-referrer" /> : null}
      <div className="event-announcement__veil" />
      <div className="event-announcement__content">
        <span className="event-announcement__brand" style={{ color: theme.accent_color }}>{brandName}</span>
        <span className="event-announcement__event">{theme.announcement_text?.trim() || theme.name}</span>
        {theme.brand_tagline?.trim() ? <span className="event-announcement__tagline">{theme.brand_tagline}</span> :
          theme.description ? <span className="event-announcement__tagline">{theme.description}</span> : null}
      </div>
      <span className="event-announcement__ornament" aria-hidden="true">
        {theme.decoration === "snow" ? "❄" : theme.decoration === "hearts" ? "♡" : theme.decoration === "petals" || theme.decoration === "flowers" ? "✿" : "✦"}
      </span>
    </section>
  );
}

export function GlobalEventTheme({ children }: { children: ReactNode }) {
  const { data: theme } = useGlobalEventTheme();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isReader = pathname.startsWith("/ler/");

  useEffect(() => {
    const root = document.documentElement;
    const properties = [
      "--event-primary", "--event-secondary", "--event-accent", "--event-background", "--event-intensity",
      "--primary", "--ring", "--accent", "--background", "--surface", "--surface-2", "--card",
      "--popover", "--secondary", "--muted", "--border", "--input",
    ];
    if (!theme) {
      properties.forEach((property) => root.style.removeProperty(property));
      root.removeAttribute("data-event-theme");
      root.removeAttribute("data-event-decoration");
      root.removeAttribute("data-event-animations");
      return;
    }
    const { primary_color, secondary_color, accent_color, background_color } = theme;
    root.setAttribute("data-event-theme", "true");
    root.setAttribute("data-event-decoration", theme.decoration);
    root.setAttribute("data-event-animations", String(theme.animations_enabled));
    root.style.setProperty("--event-primary", primary_color);
    root.style.setProperty("--event-secondary", secondary_color);
    root.style.setProperty("--event-accent", accent_color);
    root.style.setProperty("--event-background", background_color);
    root.style.setProperty("--event-intensity", String(theme.effects_intensity));
    root.style.setProperty("--primary", primary_color);
    root.style.setProperty("--ring", primary_color);
    root.style.setProperty("--accent", accent_color);
    root.style.setProperty("--background", background_color);
    root.style.setProperty("--surface", "color-mix(in srgb, " + background_color + " 86%, " + secondary_color + " 14%)");
    root.style.setProperty("--surface-2", "color-mix(in srgb, " + background_color + " 72%, " + secondary_color + " 28%)");
    root.style.setProperty("--card", "color-mix(in srgb, " + background_color + " 82%, " + secondary_color + " 18%)");
    root.style.setProperty("--popover", "color-mix(in srgb, " + background_color + " 80%, " + secondary_color + " 20%)");
    root.style.setProperty("--secondary", "color-mix(in srgb, " + secondary_color + " 72%, " + background_color + " 28%)");
    root.style.setProperty("--muted", "color-mix(in srgb, " + background_color + " 70%, " + secondary_color + " 30%)");
    root.style.setProperty("--border", "color-mix(in srgb, " + accent_color + " 22%, " + secondary_color + " 78%)");
    root.style.setProperty("--input", "color-mix(in srgb, " + secondary_color + " 70%, " + background_color + " 30%)");
  }, [theme]);

  // The active campaign also owns the visible page title; restore the normal brand when it expires.
  useEffect(() => {
    const rootElement = document.documentElement;
    const brandName = theme?.brand_name?.trim() || "Eternal";
    const previousBrand = rootElement.dataset["eventBrand"] || "Eternal";
    const parts = document.title.split(" — ");
    const lastIndex = parts.length - 1;

    if (parts[0] === previousBrand || parts[0] === "Eternal" || parts[0] === "Eternal Reading") {
      parts[0] = brandName;
    } else if (parts[lastIndex] === previousBrand || parts[lastIndex] === "Eternal" || parts[lastIndex] === "Eternal Reading") {
      parts[lastIndex] = brandName;
    }
    rootElement.dataset["eventBrand"] = brandName;
    document.title = parts.join(" — ");
  }, [theme?.brand_name, pathname]);

  return <>
    {theme && !isReader ? <EventAtmosphere theme={theme} /> : null}
    {theme && !isReader ? <EventAnnouncement theme={theme} /> : null}
    {children}
  </>;
}
