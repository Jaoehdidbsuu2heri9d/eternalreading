import { useId } from "react";

/** The Eternal sigil is vector artwork: crisp at every size, with no media request. */
export function PremiumCrest({
  variant = "eternal", className = "", compact = false,
}: { variant?: "eternal" | "eternal_sunshine" | "free"; className?: string; compact?: boolean }) {
  const id = useId().replace(/:/g, "");
  const gold = variant === "eternal_sunshine";
  const color = variant === "free" ? "#aeb3c7" : gold ? "#e9c988" : "#c6b6ff";
  const shade = gold ? "#886346" : "#65508f";
  return (
    <svg viewBox="0 0 320 320" fill="none" aria-hidden="true" className={`premium-crest ${className}`}>
      <defs>
        <linearGradient id={`crest-${id}`} x1="60" y1="42" x2="252" y2="284" gradientUnits="userSpaceOnUse">
          <stop stopColor={color} /><stop offset=".48" stopColor={gold ? "#fff0c5" : "#eee8ff"} /><stop offset="1" stopColor={shade} />
        </linearGradient>
        <radialGradient id={`crest-halo-${id}`}><stop stopColor={color} stopOpacity=".13" /><stop offset="1" stopColor={color} stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="160" cy="160" r="158" fill={`url(#crest-halo-${id})`} />
      {!compact && <g stroke={color} opacity=".2" strokeWidth=".7">
        <circle cx="160" cy="160" r="137" /><circle cx="160" cy="160" r="112" strokeDasharray="2 9" />
        <path d="M160 7v40m0 226v40M7 160h40m226 0h40M52 52l29 29m158 158 29 29M52 268l29-29M239 81l29-29" />
        <path d="M160 23 297 160 160 297 23 160Z" />
      </g>}
      <g stroke={`url(#crest-${id})`} strokeLinejoin="round">
        <path d="M160 69c-24 22-48 29-73 29v69c0 42 30 76 73 98 43-22 73-56 73-98V98c-25 0-49-7-73-29Z" fill={gold ? "#30251e" : "#211c33"} fillOpacity=".75" strokeWidth="2" />
        <path d="M160 82c-21 18-40 24-61 26v59c0 33 22 64 61 85 39-21 61-52 61-85v-59c-21-2-40-8-61-26Z" strokeWidth=".6" opacity=".55" />
        <path d="m119 117 15 18 26-28 26 28 15-18-8 35h-66l-8-35Z" fill={`url(#crest-${id})`} strokeWidth="1.5" />
        <path d="M132 160h56m-42 17h28m-14-12v65m-21-21 21 21 21-21" strokeWidth="2.5" strokeLinecap="round" />
        <path d="m135 182-14 17 16 17m48-34 14 17-16 17" strokeWidth="1.2" />
        <path d="M81 121c-16 15-23 39-13 64m7-44-18 1 5 22m7 11-16 9 16 16m8-6-12 14 18 11m2-5-5 18 23 5M239 121c16 15 23 39 13 64m-7-44 18 1-5 22m-7 11 16 9-16 16m-8-6 12 14-18 11m-2-5 5 18-23 5" strokeWidth="1.2" opacity=".7" />
      </g>
      <g fill={color}>
        <path d="m160 36 3 9 9 3-9 3-3 9-3-9-9-3 9-3Z" />
        {!compact && <><circle cx="49" cy="160" r="2" /><circle cx="271" cy="160" r="2" /><path d="m160 278 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" /></>}
      </g>
    </svg>
  );
}
