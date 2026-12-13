import { useId } from "react";

// A book opens into a winged, faceted star. No remote artwork or animated filters.
export function AwardCrest() {
  const id = "aw" + useId().replace(/[^a-z0-9]/gi, "");
  return (
    <svg className="aw-crest" viewBox="0 0 240 214" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id + "a"} x1=".15" y1="0" x2=".7" y2="1">
          <stop stopColor="#fff1c8" />
          <stop offset=".32" stopColor="#d38e36" />
          <stop offset=".59" stopColor="#fff3bb" />
          <stop offset="1" stopColor="#a56626" />
        </linearGradient>
        <radialGradient id={id + "b"}>
          <stop stopColor="#feb740" stopOpacity=".32" />
          <stop offset="1" stopColor="#f59b25" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="120" cy="96" r="96" fill={`url(#${id}b)`} />
      <g stroke="#e9bb71" opacity=".4">
        <circle cx="120" cy="98" r="75" />
        <circle cx="120" cy="98" r="81" strokeDasharray="1 8" />
        <path d="M120 4 191 99 120 194 49 99Z" />
      </g>
      {[1, -1].map((dir) => (
        <g
          key={dir}
          transform={dir === 1 ? undefined : "translate(240) scale(-1 1)"}
          fill={`url(#${id}a)`}
        >
          <path d="M120 189Q29 171 30 82Q38 156 120 184Z" />
          {Array.from({ length: 7 }, (_, i) => (
            <g key={i} transform={`rotate(${-i * 12} 120 86)`}>
              <path d="M31 89Q16 78 22 57Q34 72 31 89Z" />
              <path d="M32 91Q31 76 45 71Q46 81 32 91Z" opacity=".77" />
            </g>
          ))}
          <path d="M118 157Q100 139 66 138L56 112Q97 114 118 145ZM118 165Q95 149 67 149L62 143Q96 142 118 161Z" />
        </g>
      ))}
      <path fill={`url(#${id}a)`} d="M120 24 134 76 177 88 134 101 120 141 107 101 63 88 107 76Z" />
      <path
        d="M120 24V88L107 76ZM120 88 177 88 134 76ZM120 88 134 101 120 141ZM120 88 107 101 63 88Z"
        fill="#fff4cc"
      />
      <path d="m120 61 10 27-10 27-10-27Z" fill="#6f3b1f" />
      <path d="m120 70 5 18-5 15-5-15Z" fill="#fff1c3" />
      <path d="M120 178 129 188 120 199 111 188Z" fill={`url(#${id}a)`} />
      <g className="aw-glint" fill="#fff6d7">
        <path d="M66 40 69 52 81 55 69 58 66 70 63 58 51 55 63 52ZM176 32 178 39 185 41 178 43 176 50 174 43 167 41 174 39Z" />
      </g>
    </svg>
  );
}
