import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { EventAtmosphere } from "@/components/events/EventAtmosphere";
import { EventBackdrop } from "@/components/events/EventScenery";
import { useNearViewport } from "@/hooks/use-near-viewport";
import { useSession } from "@/hooks/useAuth";
import { useBallTheme } from "./anniversary/useBallTheme";
import {
  DisplayTheme,
  useScheduledEventTheme,
  type PublicEventTheme,
} from "@/hooks/useGlobalEventTheme";

export function EventPresentation({
  theme,
  children,
}: {
  theme: PublicEventTheme;
  children?: ReactNode;
}) {
  const { ref, near } = useNearViewport<HTMLDivElement>("120px", false, !!children);
  const [failedBanner, setFailedBanner] = useState<string | null>(null);
  const bannerUrl =
    (theme.banner_url?.startsWith("https://") ||
      theme.banner_url === "/anniversary/castelo.webp") &&
    theme.banner_url !== failedBanner
      ? theme.banner_url
      : null;
  const tagline = theme.brand_tagline?.trim() || theme.description;
  return (
    <div
      ref={ref}
      className={children ? "event-preview" : "event-global"}
      style={
        {
          "--event-accent": theme.accent_color,
          "--event-intensity": theme.effects_intensity,
          "--event-primary": theme.primary_color,
          "--event-secondary": theme.secondary_color,
          "--event-background": theme.background_color,
        } as CSSProperties
      }
    >
      <section
        aria-label={"Evento " + theme.name}
        className={"event-announcement " + (bannerUrl ? "event-announcement--banner" : "")}
      >
        {bannerUrl ? (
          <img
            src={bannerUrl}
            alt=""
            aria-hidden="true"
            className="event-announcement__image"
            width={1600}
            height={900}
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailedBanner(bannerUrl)}
          />
        ) : (
          <EventBackdrop theme={theme} />
        )}
        <div className="event-announcement__content">
          <span className="event-announcement__brand">{theme.brand_name?.trim() || "Eternal"}</span>
          <span className="event-announcement__event">
            {theme.announcement_text?.trim() || theme.name}
          </span>
          {tagline && <span className="event-announcement__tagline">{tagline}</span>}
        </div>
      </section>
      {children}
      {near && <EventAtmosphere theme={theme} />}
    </div>
  );
}

export function GlobalEventTheme({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const { data: scheduled } = useScheduledEventTheme();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const celebration = useBallTheme(user?.id, pathname);
  const theme = celebration ?? scheduled ?? null;
  const isReader = pathname.startsWith("/ler/");

  useEffect(() => {
    const root = document.documentElement;
    root.toggleAttribute("data-eternal-ball", !!celebration);
    const properties = [
      "--event-primary",
      "--event-secondary",
      "--event-accent",
      "--event-background",
      "--event-intensity",
      "--primary",
      "--ring",
      "--accent",
      "--background",
      "--surface",
      "--surface-2",
      "--card",
      "--popover",
      "--secondary",
      "--muted",
      "--border",
      "--input",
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
    root.style.setProperty(
      "--surface",
      "color-mix(in srgb, " + background_color + " 86%, " + secondary_color + " 14%)",
    );
    root.style.setProperty(
      "--surface-2",
      "color-mix(in srgb, " + background_color + " 72%, " + secondary_color + " 28%)",
    );
    root.style.setProperty(
      "--card",
      "color-mix(in srgb, " + background_color + " 82%, " + secondary_color + " 18%)",
    );
    root.style.setProperty(
      "--popover",
      "color-mix(in srgb, " + background_color + " 80%, " + secondary_color + " 20%)",
    );
    root.style.setProperty(
      "--secondary",
      "color-mix(in srgb, " + secondary_color + " 72%, " + background_color + " 28%)",
    );
    root.style.setProperty(
      "--muted",
      "color-mix(in srgb, " + background_color + " 70%, " + secondary_color + " 30%)",
    );
    root.style.setProperty(
      "--border",
      "color-mix(in srgb, " + accent_color + " 22%, " + secondary_color + " 78%)",
    );
    root.style.setProperty(
      "--input",
      "color-mix(in srgb, " + secondary_color + " 70%, " + background_color + " 30%)",
    );
  }, [theme, celebration]);

  // The active campaign also owns the visible page title; restore the normal brand when it expires.
  useEffect(() => {
    const rootElement = document.documentElement;
    const brandName = theme?.brand_name?.trim() || "Eternal";
    const previousBrand = rootElement.dataset["eventBrand"] || "Eternal";
    const parts = document.title.split(" — ");
    const lastIndex = parts.length - 1;

    if (parts[0] === previousBrand || parts[0] === "Eternal" || parts[0] === "Eternal Reading") {
      parts[0] = brandName;
    } else if (
      parts[lastIndex] === previousBrand ||
      parts[lastIndex] === "Eternal" ||
      parts[lastIndex] === "Eternal Reading"
    ) {
      parts[lastIndex] = brandName;
    }
    rootElement.dataset["eventBrand"] = brandName;
    document.title = parts.join(" — ");
  }, [theme?.brand_name, pathname]);

  return (
    <DisplayTheme.Provider value={theme}>
      {theme && !isReader ? <EventPresentation theme={theme} /> : null}
      {children}
    </DisplayTheme.Provider>
  );
}
