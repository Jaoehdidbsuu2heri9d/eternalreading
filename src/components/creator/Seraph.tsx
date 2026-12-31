import { useId } from "react";
import "./seraph.css";

export function Seraph({ portrait = false, wing = false }: { portrait?: boolean; wing?: boolean }) {
  const id = useId();
  const ink = "url(#" + id + "-ink)",
    gold = "url(#" + id + "-gold)";
  return (
    <svg className="cr-seraph" aria-hidden="true" viewBox="0 0 600 346" fill="none">
      <defs>
        <clipPath id={id + "-rim"}>
          <path
            clipRule="evenodd"
            d="M-50 -50H650V400H-50Z M200 182a100 100 0 1 0 200 0a100 100 0 1 0 -200 0Z"
          />
        </clipPath>
        <linearGradient id={id + "-gold"} x1="0" x2=".7" y2="1">
          <stop stopColor="#ae611b" />
          <stop offset=".28" stopColor="#fff4bd" />
          <stop offset=".53" stopColor="#f4b85d" />
          <stop offset=".76" stopColor="#fff2c2" />
          <stop offset="1" stopColor="#9c531e" />
        </linearGradient>
        <linearGradient id={id + "-ink"} x2=".2" y2="1">
          <stop stopColor="#c7adff" />
          <stop offset=".27" stopColor="#5b3488" />
          <stop offset=".7" stopColor="#160d2d" />
          <stop offset="1" stopColor="#050516" />
        </linearGradient>
        <g id={id + "-wing"}>
          <path
            d="M214 178Q125 183 15 59Q122 126 182 111L244 138Z"
            fill={ink}
            stroke={gold}
            strokeWidth="3"
          />
          {Array.from({ length: 8 }, (_, i) => (
            <path
              key={i}
              d="M238 138Q162 153 32 77Q116 184 232 158L239 142Q167 161 92 119Q157 148 238 138"
              transform={"rotate(" + -i * 4 + " 238 146) translate(" + i * 6 + " 0)"}
              fill={ink}
              stroke={gold}
              strokeWidth="1.7"
            />
          ))}
          <path d="M221 149Q121 163 40 86L146 143 125 124Z" fill={gold} />
          <path
            d="M111 116 171 126 214 150 139 132Z"
            stroke={gold}
            fill="#140d23"
            strokeWidth="2"
          />
          <path d="M143 126 166 125 178 135 159 135Z" fill="#f4c47a" />
        </g>
      </defs>
      {!portrait && (
        <>
          <circle cx="300" cy="185" r="141" stroke="#d797ff" opacity=".34" />
          <circle
            cx="300"
            cy="185"
            r="134"
            stroke="#edc28b"
            strokeDasharray="1 8"
            strokeWidth="5"
          />
        </>
      )}
      <g clipPath={"url(#" + id + "-rim)"}>
        {[0, 1].map((side) => (
          <g key={side} transform={side ? "translate(600) scale(-1 1)" : ""}>
            <use href={"#" + id + "-wing"} transform="rotate(-26 236 169) translate(16 8)" />
            {!wing && (
              <>
                <use href={"#" + id + "-wing"} transform="rotate(20 236 151) translate(12 8)" />
                <use href={"#" + id + "-wing"} transform="rotate(-6 236 151)" />
              </>
            )}
          </g>
        ))}
      </g>
      <g stroke={gold} strokeWidth="3">
        <circle cx="300" cy="182" r="103" fill={portrait ? "none" : "#0d071b"} />
        <circle cx="300" cy="182" r="98" strokeWidth="5" />
        <g className="cr-wheel">
          {portrait && !wing && (
            <g transform="rotate(-26 300 182)">
              <ellipse
                cx="300"
                cy="182"
                rx="139"
                ry="110"
                strokeWidth="1.6"
                strokeDasharray="40 4 3 4"
              />
              <circle cx="161" cy="182" r="6" fill="#bb83ff" />
              <circle cx="439" cy="182" r="4" fill="white" />
            </g>
          )}
          <circle cx="300" cy="182" r="111" strokeDasharray="26 8 2 8" strokeWidth="2" />
          {Array.from({ length: 12 }, (_, i) => (
            <g key={i} transform={"rotate(" + i * 30 + " 300 182)"}>
              <path
                d="M300 58 306 73 300 85 294 73Z"
                fill={i % 3 ? "#c190ff" : "#ffdb81"}
                strokeWidth="1.5"
              />
              <circle cx="314" cy="76" r="1.5" fill="white" />
            </g>
          ))}
        </g>
        {!wing && (
          <g className="cr-diadem">
            <path
              d="M254 80 241 34 272 58 276 31 289 46 300 8 311 46 324 31 328 58 359 34 346 80Q300 66 254 80Z"
              fill={ink}
            />
            <path d="M251 55 266 67 300 61 334 67 349 55M253 86Q300 71 347 86" />
            <path d="M300 29 311 52 300 72 289 52Z" fill="#f5dbff" />
          </g>
        )}
      </g>
      {!portrait && (
        <g className="cr-gaze">
          <path
            d="M209 182Q300 84 391 182Q300 280 209 182Z"
            fill={ink}
            stroke={gold}
            strokeWidth="5"
          />
          <circle cx="300" cy="182" r="39" stroke={gold} strokeWidth="4" fill="#100522" />
          <path d="M300 143 315 182 300 221 285 182Z" fill={gold} />
          <circle cx="287" cy="168" r="6" fill="white" />
        </g>
      )}
      <path
        d="M260 273 300 304 340 273 318 306 300 335 282 306Z"
        stroke={gold}
        strokeWidth="3"
        fill={ink}
      />
      {portrait && !wing ? (
        <g className="cr-watcher">
          <path
            d="M253 292Q300 239 347 292 Q300 342 253 292Z"
            stroke={gold}
            strokeWidth="5"
            fill={ink}
          />
          <circle cx="300" cy="292" r="18" fill="#703eaa" stroke={gold} strokeWidth="3" />
          <path d="M300 274 308 292 300 310 292 292Z" fill="#fff1bd" />
        </g>
      ) : (
        <path d="M300 271 311 293 300 318 289 293Z" fill={gold} />
      )}
    </svg>
  );
}
