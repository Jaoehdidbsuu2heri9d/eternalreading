import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import logoAsset from "@/assets/eternal-logo.jpeg.asset.json";
import { useGlobalEventTheme } from "@/hooks/useGlobalEventTheme";

// The image can fail before React attaches the error listener during hydration.
function recoverLogo(img: HTMLImageElement | null) {
  if (img?.complete && !img.naturalWidth && img.getAttribute("src") !== "/favicon.png")
    img.src = "/favicon.png";
}

export function LogoMark() {
  return (
    <img
      src={logoAsset.url}
      alt=""
      width={44} height={44}
      className="size-full rounded-full bg-background object-cover"
      ref={recoverLogo}
      onError={({ currentTarget }) => recoverLogo(currentTarget)}
    />
  );
}

/** Marca do Eternal. */
export function Logo({ className, to = "/", compact = false }: { className?: string; to?: string; compact?: boolean }) {
  const { data: theme } = useGlobalEventTheme();
  const eventName = theme?.brand_name?.trim();
  const brandName = eventName || "Eternal Reading";
  const standard = !eventName || /^eternal( reading)?$/i.test(eventName);
  return (
    <Link
      to={to}
      className={cn("group inline-flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:ring-2 focus-visible:ring-ring", className)}
      title={brandName}
      aria-label={brandName}
    >
      <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-white/80 via-primary/65 to-transparent p-px shadow-[0_0_20px_-8px_var(--primary)] sm:size-11">
        <LogoMark />
      </span>
      {!compact && (standard ? (
        <span className="flex flex-col gap-1 font-display leading-none">
          <span className="text-xl font-black tracking-[-0.045em] text-foreground sm:text-2xl">Eternal</span>
          <span className="text-gradient-eternal text-[9px] font-bold uppercase tracking-[0.31em] sm:text-[10px]">Reading</span>
        </span>
      ) : (
        <span className="line-clamp-2 min-w-0 break-words font-display text-sm font-bold leading-tight text-foreground sm:text-base">{eventName}</span>
      ))}
    </Link>
  );
}
