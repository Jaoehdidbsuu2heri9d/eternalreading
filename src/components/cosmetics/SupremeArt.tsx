import { useId } from "react";
import type { House } from "@/lib/supreme";
import "./supreme.css";

const sides = [-1, 1];
const star = "M0-8 1.7-2 7 0 1.7 2 0 8-1.7 2-7 0-1.7-2Z";
const glyph = {
  sol: "M-18-8-9 0-7-10 0-3 7-10 9 0 18-8 13 7H-13ZM-12 9H12L10 12H-10Z",
  lua: "M6-15A16 16 0 1 0 16 6A14 14 0 0 1 6-15ZM8-11 10-5 16-3 10-1 8 5 6-1 0-3 6-5Z",
  nox: "M-17-14-6-7 0-15 6-7 17-14 13-2 6 3 0 16-6 3-13-2ZM-9-5-6 0-2-1ZM9-5 6 0 2-1Z",
};
const crest = {
  sol: "M0-48 0-64 10-50 18-58 20-46 33-54 32-39 48-45 40-31 52-31 43-21Q29-47 0-48Z",
  lua: "M0-50C24-52 41-75 26-42Q51-57 42-29Q61-37 49-9Q45-41 0-50Z",
  nox: "M0-49 19-56 14-48Q35-46 40-66L44-44 59-49 46-25 56-31 49-9 35-33 14-44Z",
};
const wing = {
  sol: "M5 51Q36 49 54 6Q56 23 47 30L55 26Q48 43 33 45L40 47Q25 55 5 54Z",
  lua: "M1 52C17 70 60 32 51 12C52 39 28 52 1 52ZM13 49Q40 32 48 12Q41 47 13 49Z",
  nox: "M4 51 38 49 31 44 55 37 42 33 62 4 47 14 35 34Z",
};

function Metal({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={id} x1=".15" y1="0" x2=".62" y2="1">
        <stop stopColor="#fffce8" />
        <stop offset=".21" stopColor="currentColor" />
        <stop offset=".34" stopColor="#fffee4" />
        <stop offset=".43" stopColor="currentColor" />
        <stop offset=".58" stopColor="#452846" />
        <stop offset=".79" stopColor="currentColor" />
        <stop offset=".92" stopColor="#fff9df" />
        <stop offset="1" stopColor="currentColor" />
      </linearGradient>
    </defs>
  );
}
export function SupremeFrame({
  house,
  color,
  active,
  small = false,
}: {
  house: House;
  color: string;
  active: boolean;
  small?: boolean;
}) {
  const id = "crest" + useId().replace(/[^a-z0-9]/gi, "");
  const metal = "url(#" + id + ")";
  return (
    <svg
      viewBox="-50 -50 100 100"
      fill="none"
      aria-hidden="true"
      style={{ color }}
      className="supreme-frame"
      data-house={house}
      data-running={active}
    >
      <Metal id={id} />
      <circle r="50" stroke="#1a1023" strokeWidth="8" />
      <circle r="50" stroke={metal} strokeWidth="6" />
      <circle r="50" stroke="#291631" strokeWidth="2.4" />
      <circle
        r="50"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeDasharray={house === "sol" ? "12 3 1 2" : house === "lua" ? "1 4" : "6 12"}
        className="supreme-orbit"
      />
      {sides.map((s) => (
        <g key={s} transform={"scale(" + s + " 1)"} strokeLinejoin="round">
          <path d={crest[house]} fill={metal} stroke="#27132e" strokeWidth="1.5" />
          <path d={wing[house]} fill={metal} stroke="#231b36" strokeWidth="1" />
          <path
            d="M12-47Q45-46 48-10Q37-39 12-47ZM6 50Q34 38 44 25Q38 46 6 50Z"
            fill={metal}
            stroke="currentColor"
            strokeWidth=".9"
          />
          {!small && (
            <>
              <path
                d="M0 54 Q38 62 54 6 M0-51 Q45-56 51-7"
                stroke="currentColor"
                strokeWidth=".8"
              />
              <path d="M49-13 56 0 49 12 44 0Z" fill={metal} stroke="#211829" />
              <path d="M49-6 52 0 49 6 47 0Z" fill="white" />
              <g transform="translate(37 -39) scale(.8)">
                <path className="supreme-flare" d={star} fill="white" />
              </g>
            </>
          )}
        </g>
      ))}
      <path d="M-17-49 0-57 17-49 0-42Z" fill={metal} stroke="#1b0b2b" />
      <path
        d={glyph[house]}
        transform="translate(0 -51) scale(.8)"
        fillRule="evenodd"
        fill={metal}
        stroke="#26112e"
        strokeWidth="2.7"
        paintOrder="stroke"
      />
      <path d="M-17 49 0 42 17 49 0 63Z" stroke="#291731" fill={metal} />
      <path d="M-8 49 0 45 8 49 0 59Z" fill="currentColor" stroke="#35102d" strokeWidth="1.7" />
      <path d="M-7 49 0 45 1 52Z" fill="#fffbe1" />
      <g transform="translate(0 50)">
        <path className="supreme-flare" d={star} fill="#fffced" />
      </g>
    </svg>
  );
}

export function SupremeOpening({
  house,
  paint,
  lite,
}: {
  house: House;
  paint: string;
  lite: boolean;
}) {
  const count = lite ? 8 : 16;
  return (
    <g
      className="supreme-opening"
      data-house={house}
      fill={paint}
      stroke="#fff6ed"
      strokeWidth=".7"
    >
      {house === "sol" && (
        <g className="supreme-sun">
          {Array.from({ length: count }, (_, i) => (
            <g key={i} transform={"rotate(" + (360 * i) / count + ")"}>
              <path d={i % 2 ? "M-6-78 0-120 6-78 0-90Z" : "M-8-80 0-167 8-80 0-104Z"} />
              <path d={star} transform="translate(0 -125)" />
            </g>
          ))}
        </g>
      )}
      {house === "lua" && (
        <g className="supreme-tide">
          {sides.map((s) => (
            <g key={s} transform={"scale(" + s + " 1)"}>
              <path d="M26-99C176-87 162 95 28 99C137 68 134-70 26-99Z" />
              <ellipse
                cx="0"
                cy="0"
                rx="155"
                ry="75"
                transform="rotate(25)"
                fill="none"
                stroke={paint}
                strokeWidth="1.6"
              />
              <path d={star} transform="translate(126 72) scale(2.4)" />
            </g>
          ))}
        </g>
      )}
      {house === "nox" &&
        sides.map((s) => (
          <g key={s} transform={"scale(" + s + " 1)"}>
            <g className="supreme-rift">
              <path d="M54-46 105-105 182-118 137-68 162-75 115-22 143-34 99 14 82 43Q111-57 54-46Z" />
              <path d="M59-44 155-103 102-41 134-60 92-9 103-57Z" fill="#310e30" />
              <path d="M63 33 149-15 109 30 137 24 76 81 98 43 64 59Z" />
            </g>
          </g>
        ))}
      <g transform="translate(0 -92) scale(2)">
        <path
          d={glyph[house]}
          fillRule="evenodd"
          strokeWidth="2"
          stroke="#26122e"
          paintOrder="stroke"
        />
      </g>
    </g>
  );
}
export function SupremePoster({ house }: { house: House }) {
  return (
    <div aria-hidden className="supreme-poster" data-house={house}>
      <svg viewBox="-100 -100 200 200" fill="none">
        <circle r="85" stroke="currentColor" strokeDasharray="1 6" strokeWidth="5" />
        <circle r="78" stroke="currentColor" />
        {Array.from({ length: 8 }, (_, i) => (
          <path
            key={i}
            d={star}
            fill="white"
            transform={"rotate(" + i * 45 + ") translate(0 -78)"}
          />
        ))}
        <path d={glyph[house]} transform="scale(2)" fill="currentColor" fillRule="evenodd" />
      </svg>
      <span>
        <SupremeFrame house={house} color="var(--royal)" active={false} />
      </span>
    </div>
  );
}
