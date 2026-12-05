import { cn } from "@/lib/utils";

type Tone = "default" | "primary" | "success" | "muted" | "eternal";

const tones: Record<Tone, string> = {
  default: "bg-secondary text-secondary-foreground",
  primary: "border-primary/20 bg-primary/15 text-primary-foreground ring-1 ring-primary/20",
  success: "bg-success/15 text-success",
  muted: "bg-muted text-muted-foreground",
  eternal: "gradient-eternal border-white/15 text-primary-foreground shadow-[0_6px_20px_-10px_var(--primary)]",
};

export function Badge({
  children,
  tone = "default",
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-white/[.08] px-2.5 py-1 text-[11px] font-semibold leading-none tracking-[.01em] shadow-sm backdrop-blur-md",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
