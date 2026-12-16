import { useId } from "react";

/** Faceted seasonal insignia, painted once without images or animation loops. */
export function SeasonCrest({ jade }: { jade: boolean }) {
  const id = useId().replace(/[^a-z\d_-]/gi, "");
  const paint = (key: string) => `url(#${id}-${key})`;
  const light = jade ? "#8bffe1" : "#9addff";
  const mid = jade ? "#08ac84" : "#6574fc";
  const deep = jade ? "#014242" : "#271b82";
  return (
    <svg aria-hidden="true" viewBox="0 0 360 280" fill="none">
      <defs>
        <linearGradient id={id + "-gold"} x2=".25" y2="1">
          <stop stopColor="#fffcee" />
          <stop offset=".33" stopColor="#ffcf79" />
          <stop offset=".54" stopColor="#b47434" />
          <stop offset=".76" stopColor="#ffeaac" />
          <stop offset="1" stopColor="#c5792e" />
        </linearGradient>
        <radialGradient id={id + "-halo"}>
          <stop offset=".38" stopColor={deep} />
          <stop offset=".53" stopColor={light} />
          <stop offset=".62" stopColor={mid} stopOpacity=".7" />
          <stop offset="1" stopColor={mid} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id + "-night"} x2=".6" y2="1">
          <stop stopColor={deep} />
          <stop offset=".6" stopColor="#070d28" />
          <stop offset="1" stopColor={mid} />
        </linearGradient>
      </defs>
      <g transform="translate(180 140)">
        <circle r="135" fill={paint("halo")} />
        <g stroke={paint("gold")}>
          <circle r="109" opacity=".5" />
          <circle r="100" strokeDasharray="1 6.85" strokeWidth="5" opacity=".7" />
          <circle r="87" opacity=".7" />
          <ellipse rx="171" ry="58" transform="rotate(-24)" opacity=".55" />
          <circle r="70" fill={paint("night")} strokeWidth="2.5" />
        </g>
        {[-1, 1].map((side) => (
          <g key={side} transform={`scale(${side} 1)`}>
            <path d="M0 -90 12 -42 58 -59 39 -12 70 16 26 31 0 97" fill={paint("gold")} />
            <path d="M0 -73 10 -33 46 -47 32 -10 54 10 22 21 0 81" fill={deep} />
            <path
              d="M26 3 Q90 -10 150 -68 L126 -21 Q93 3 42 15 L128 -12 102 16 39 27 99 25 78 44 26 37Z"
              fill={paint("gold")}
            />
            <path
              d="M34 6 Q95 -10 138 -53 L113 -25 Q93 -11 34 6 M39 18 115 -5 93 9Z"
              fill="#fff9de"
            />
            <path d="M11 44 77 52 41 63 0 106Z" fill={paint("gold")} />
            <path
              d="M0 -55 37 0 0 68"
              fill={side > 0 ? mid : light}
              stroke="#fff0bd"
              strokeWidth="3"
            />
            <path d="M0 -51 18 1 0 22" fill={side > 0 ? "#eaffff" : mid} />
            <path d="M0 22 34 0 0 63Z" fill={side > 0 ? deep : mid} />
            <path
              d="M0 -137 4 -118 12 -110 4 -105 0 -90 -4 -105 -12 -110 -4 -118Z"
              transform={side > 0 ? "rotate(180)" : ""}
              fill={paint("gold")}
            />
            {[
              [96, -72],
              [132, 37],
              [61, 89],
              [153, -2],
              [45, -97],
            ].map(([x, y], i) => (
              <path
                key={i}
                d="M0 -8 1.5 -1.5 6 0 1.5 1.5 0 8 -1.5 1.5 -6 0 -1.5 -1.5Z"
                transform={`translate(${x} ${y}) scale(${i % 2 ? 0.55 : 1})`}
                fill="#ffecbc"
              />
            ))}
          </g>
        ))}
      </g>
    </svg>
  );
}
