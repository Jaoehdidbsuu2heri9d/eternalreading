import { useState, type ImgHTMLAttributes } from "react";
import { useNearViewport } from "@/hooks/use-near-viewport";
import { useHomeSource } from "./useHomeSource";

export function HomeImage({
  src,
  onError,
  ...props
}: Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & { src: string }) {
  const { ref, near } = useNearViewport<HTMLImageElement>("360px");
  const [broken, fail] = useState<string>();
  const candidate =
    broken === src
      ? src
      : src.replace(
          /^(\/api\/public\/media\/r2\/covers\/v5-[a-f0-9-]{36})\.(?:png|jpe?g|webp)(?:\?.*)?$/i,
          "$1-240.webp",
        );
  const signed = useHomeSource(candidate, near);
  return (
    <img
      {...props}
      ref={ref}
      src={signed || undefined}
      onError={(event) => (candidate !== src ? fail(src) : onError?.(event))}
    />
  );
}
