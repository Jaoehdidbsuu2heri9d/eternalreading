import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import logoAsset from "@/assets/eternal-logo.jpeg.asset.json";
import { useGlobalEventTheme } from "@/hooks/useGlobalEventTheme";

// The image can fail before React attaches the error listener during hydration.
function recoverLogo(img: HTMLImageElement | null) {
  if (img?.complete && !img.naturalWidth && img.getAttribute("src") !== "/favicon.png")
    img.src = "/favicon.png";
}

/** Marca do Eternal. */
export function Logo({ className, to = "/" }: { className?: string; to?: string }) {
  const { data: theme } = useGlobalEventTheme();
  const brandName = theme?.brand_name?.trim() || "Eternal";
  return (
    <Link
      to={to}
      className={cn("group inline-flex items-center gap-2", className)}
      aria-label={brandName}
    >
      <span className="relative inline-block h-10 w-10 shrink-0 overflow-hidden rounded-full ring-1 ring-border sm:h-12 sm:w-12">
        <img
          src={logoAsset.url}
          alt=""
          className="h-full w-full object-cover"
          ref={recoverLogo}
          onError={({ currentTarget }) => recoverLogo(currentTarget)}
        />
      </span>
      <span className="min-w-0 truncate font-display text-base font-semibold tracking-tight text-gradient-eternal sm:text-lg">
        {brandName}
      </span>
    </Link>
  );
}
