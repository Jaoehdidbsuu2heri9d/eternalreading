export const starColors = ["#77f0ce", "#70caff", "#c499ff", "#ff9175", "#ffda73"];
export function StarSeal({ stage, active }: { stage: number; active: boolean }) {
  return (
    <svg
      className="pointer-events-none absolute -inset-[14%] size-[128%] overflow-visible"
      viewBox="-64 -64 128 128"
      aria-hidden
      style={{ color: starColors[stage - 1] }}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
    >
      <circle r="52" strokeWidth={5} stroke="#100d24" />
      <circle r="53" />
      <circle r="49" opacity=".7" />
      <circle
        r="57"
        strokeDasharray="14 6 1 6"
        className={active ? "motion-safe:animate-[spin_20s_linear_infinite]" : ""}
      />
      {[1, -1].map((sign) => (
        <g key={sign} transform={"scale(" + sign + " 1)"}>
          <path fill="#231531" d="M0 59 Q42 49 56 7 L53 35 46 31 41 48 35 42 27 54 20 50 9 62Z" />
          <path d="M20 51Q46 31 55 5" stroke="#fff7bf" />
        </g>
      ))}
      {Array.from({ length: stage }, (_, i) => (
        <path
          key={i}
          transform={"rotate(" + (i - (stage - 1) / 2) * 20 + ")"}
          d="M0 -66 3 -57 8 -54 3 -52 0 -45 -3 -52 -8 -54 -3 -57Z"
          fill="#fff5c9"
          stroke="#171329"
          strokeWidth={1}
        />
      ))}
      <path d="M0 43 9 54 0 65 -9 54Z" fill="#251335" />
      <path d="M0 49 4 54 0 59 -4 54Z" fill="currentColor" />
    </svg>
  );
}
