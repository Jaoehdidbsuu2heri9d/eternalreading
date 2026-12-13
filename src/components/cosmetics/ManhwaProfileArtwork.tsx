import type { CSSProperties } from "react";
import type { cosmeticPalette } from "@/lib/cosmetic-art";
import type { ManhwaProfileStyle } from "@/lib/profile-effects";
import "./manhwa-profile-effects.css";

type ArtPalette = ReturnType<typeof cosmeticPalette>;
type ManhwaProfileArtworkProps = {
  variant: ManhwaProfileStyle;
  id: string;
  palette: ArtPalette;
  limited: boolean;
  compact: boolean;
  still: boolean;
};

const soulPositions = [
  [91, 70],
  [77, 85],
  [96, 40],
  [68, 95],
  [87, 28],
  [58, 88],
  [98, 77],
  [80, 54],
] as const;
const portalGlyphs = Array.from({ length: 12 }, (_, index) => ({
  angle: index * 30,
  x: 180 + Math.sin((index * Math.PI) / 6) * 130,
  y: 175 - Math.cos((index * Math.PI) / 6) * 130,
}));

function ArtDefs({ id, palette }: { id: string; palette: ArtPalette }) {
  return (
    <defs>
      <linearGradient id={`${id}-manhwa-energy`} x1="0" y1="1" x2="1" y2="0">
        <stop stopColor={palette.dark} />
        <stop offset=".42" stopColor={palette.base} />
        <stop offset=".76" stopColor={palette.secondary} />
        <stop offset="1" stopColor={palette.light} />
      </linearGradient>
      <linearGradient id={`${id}-manhwa-armor`} x1="0" y1="1" x2="1" y2="0">
        <stop stopColor="#0d101c" stopOpacity=".1" />
        <stop offset=".35" stopColor={palette.dark} />
        <stop offset=".82" stopColor="#141126" />
        <stop offset="1" stopColor={palette.base} stopOpacity=".5" />
      </linearGradient>
      <radialGradient id={`${id}-manhwa-aura`}>
        <stop stopColor={palette.secondary} stopOpacity=".25" />
        <stop offset=".46" stopColor={palette.base} stopOpacity=".15" />
        <stop offset="1" stopColor={palette.base} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-manhwa-void`}>
        <stop stopColor="#070a19" stopOpacity=".94" />
        <stop offset=".7" stopColor={palette.dark} stopOpacity=".82" />
        <stop offset="1" stopColor={palette.base} stopOpacity=".4" />
      </radialGradient>
    </defs>
  );
}

function ShadowKnight({
  id,
  index,
  x,
  y,
  scale,
  palette,
}: {
  id: string;
  index: number;
  x: number;
  y: number;
  scale: number;
  palette: ArtPalette;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={index === 0 ? 1 : 0.78}>
      <g
        className="manhwa-art__knight"
        style={{ "--knight-delay": `${index * -1.7}s` } as CSSProperties}
      >
        <ellipse cx="0" cy="-40" rx="69" ry="91" fill={`url(#${id}-manhwa-aura)`} />
        {index === 0 && (
          <g className="manhwa-art__crest" fill={`url(#${id}-manhwa-energy)`}>
            <path
              opacity=".7"
              d="M-17-65C-36-91-6-94-25-124Q-5-115-4-98C4-109-4-116 14-130C3-110 20-115 13-93Q23-106 39-103C9-93 34-82 15-63Z"
            />
            <path
              d="M-5-72C-14-85 0-86-12-105C9-94-3-92 9-85Q8-94 21-101C12-86 19-79 9-70Z"
              fill={palette.secondary}
            />
          </g>
        )}
        <path
          d="M-31 60Q-58 10-27-32L-17-46H17L30-32Q54 3 36 31L45 63 13 54 1 76-13 55Z"
          fill={`url(#${id}-manhwa-armor)`}
        />
        <path
          d="M-26-28-49-17-42-45-23-39-14-50H15L27-39 48-45 42-14 26-28 16-9H-16Z"
          fill={palette.dark}
          stroke={palette.base}
          strokeWidth="1.2"
        />
        <path
          d="M-17-47-19-65-12-75-19-96-4-84 0-94 6-82 22-96 16-74 21-64 16-47 0-39Z"
          fill="#111022"
          stroke={palette.secondary}
          strokeOpacity=".75"
          strokeWidth="1.2"
        />
        <path
          d="M0-86V-43M-14-70 0-61 16-71M-13-50-5-47M8-47 14-52"
          fill="none"
          stroke={palette.base}
          strokeWidth="1.1"
        />
        <path
          d="M-42-45-24-39-13-31-23-35ZM48-45 27-39 14-28 30-36ZM-19-96-4-84-1-66-8-81ZM22-96 6-82 1-67 11-81Z"
          fill={palette.secondary}
          opacity=".92"
        />
        <path
          d="M-14-60Q-24-60-32-75Q-26-68-12-65L-4-59ZM12-64Q27-68 35-81Q29-63 12-60Z"
          fill={palette.base}
        />
        <path
          className="manhwa-art__eyes"
          d="m-13-63 10 3-3 3-7-2Zm16 3 11-4-1 5-8 2Z"
          fill={palette.light}
        />
        <path
          d="m-13-22 13 11 14-11-6 31H-7Zm-16-1 9 12-8 19-10-16Zm57 0-9 12 8 19 10-16Z"
          fill={palette.base}
          fillOpacity=".24"
          stroke={palette.secondary}
          strokeOpacity=".55"
          strokeWidth=".8"
        />
        <path d="M-14-23 0-11 15-23 0-4ZM0-2 5 3 0 12-5 3Z" fill={`url(#${id}-manhwa-energy)`} />
        <path
          d="M0-30 5-21 0-14-5-21Z"
          fill={palette.light}
          stroke={palette.base}
          strokeWidth="2"
        />
        <path
          d="M-10 13 0 21 10 13M-9 23 0 31 10 23M-8 33 0 40 9 33"
          fill="none"
          stroke={palette.base}
          strokeOpacity=".5"
        />
        <path
          d="m-35-7-7 7 2 25-5 14 4 32 4-31 7-11-1-24ZM33-3l7 5 5 22-5 13-9-5 4-8Z"
          fill={palette.dark}
          stroke={palette.base}
          strokeOpacity=".6"
        />
        <path d="M-39 3V69" stroke={palette.light} strokeWidth="1.5" />
        <path d="m-53-3 15-4 13 4-13 4Z" fill={palette.secondary} />
        <path
          d="M-30 48Q-15 64-30 84M20 45Q43 66 21 87M0 44Q-10 69 6 92"
          fill="none"
          stroke={palette.base}
          strokeWidth="2"
          opacity=".38"
        />
      </g>
    </g>
  );
}

function ShadowArmy({
  id,
  palette,
  limited,
}: {
  id: string;
  palette: ArtPalette;
  limited: boolean;
}) {
  return (
    <svg
      className="manhwa-art__focal manhwa-art__army"
      data-profile-focal="shadow-army"
      viewBox="0 0 360 340"
      fill="none"
    >
      <ArtDefs id={id} palette={palette} />
      <ellipse cx="237" cy="231" rx="156" ry="154" fill={`url(#${id}-manhwa-aura)`} />
      <g className="manhwa-art__soul-veil" fill={palette.base} fillOpacity=".13">
        <path d="M327 348C264 282 342 259 291 206 277 191 291 161 312 139 271 157 265 177 274 207 291 266 235 291 273 348Z" />
        <path d="M201 346C160 303 189 266 160 244 143 230 158 211 172 195 132 212 129 233 146 259 166 294 140 304 156 347Z" />
        <path d="M246 348C195 289 258 258 233 226 216 205 230 187 248 169 203 190 207 220 220 240 243 279 193 298 217 348Z" />
      </g>
      {!limited && <ShadowKnight id={id} index={4} x={95} y={256} scale={0.61} palette={palette} />}
      <ShadowKnight id={id} index={2} x={151} y={229} scale={0.79} palette={palette} />
      {!limited && (
        <ShadowKnight id={id} index={3} x={332} y={228} scale={0.79} palette={palette} />
      )}
      <ShadowKnight id={id} index={1} x={288} y={203} scale={0.92} palette={palette} />
      <ShadowKnight id={id} index={0} x={226} y={231} scale={1.2} palette={palette} />
      <g className="manhwa-art__ground-rune" stroke={`url(#${id}-manhwa-energy)`} opacity=".75">
        <ellipse cx="230" cy="303" rx="115" ry="22" />
        <ellipse cx="230" cy="303" rx="99" ry="16" strokeWidth=".65" />
        <path d="m134 298 20 10m21-24 7 13m42-15v13m43-10-7 13m38-9-13 13m30 3-21 3" />
        <path d="M127 303Q217 323 337 296" strokeWidth="2.2" strokeDasharray="18 12 2 8" />
      </g>
      <path
        className="manhwa-art__soul-ribbon"
        d="M357 318C269 267 259 333 150 310S85 300 64 314M360 301C271 249 279 311 177 287"
        stroke={palette.secondary}
        strokeWidth="1.5"
        opacity=".7"
      />
    </svg>
  );
}

function Monarch({ id, palette }: { id: string; palette: ArtPalette }) {
  return (
    <svg
      className="manhwa-art__focal manhwa-art__monarch"
      data-profile-focal="monarch"
      viewBox="0 0 360 360"
      fill="none"
    >
      <ArtDefs id={id} palette={palette} />
      <circle cx="190" cy="147" r="160" fill={`url(#${id}-manhwa-aura)`} />
      <g className="manhwa-art__royal-halo" stroke={palette.base} opacity=".55">
        <circle cx="190" cy="147" r="112" strokeWidth=".8" />
        <circle cx="190" cy="147" r="121" strokeWidth="2" strokeDasharray="1 16" />
        <path d="M190 13V34M190 260v20M55 147H77m225 0h21M94 51l16 16m160 160 16 16M96 243l16-16M270 67l16-16" />
        <path
          d="m190 22 6 8-6 8-6-8Zm0 235 6 8-6 8-6-8ZM66 141l7 6-7 6-7-6Zm245 0 7 6-7 6-7-6Z"
          fill={palette.secondary}
          stroke="none"
        />
      </g>
      <g className="manhwa-art__crown">
        <path
          d="M99 118 132 142 146 83 171 117 190 58 211 117 237 83 249 142 282 118 256 198H125Z"
          fill={`url(#${id}-manhwa-armor)`}
          stroke={`url(#${id}-manhwa-energy)`}
          strokeWidth="2.4"
        />
        <path
          d="m114 132 20 15 15-42 24 27 17-48 20 48 23-27 13 42 21-15-18 56H132Z"
          fill={palette.base}
          fillOpacity=".12"
          stroke={palette.secondary}
          strokeOpacity=".5"
          strokeWidth=".7"
        />
        <path
          d="M145 154 158 183H145L134 157ZM235 154 222 183H235L246 157ZM177 153l13-18 14 18-14 31Z"
          fill={palette.light}
          fillOpacity=".8"
        />
        <path d="m190 146 6 9-6 17-6-17Z" fill={palette.base} />
        <path
          d="M125 198Q190 215 256 198L252 211Q190 232 129 211Z"
          fill={palette.dark}
          stroke={palette.secondary}
          strokeWidth="1.5"
        />
        <path d="M139 207Q190 217 242 207" stroke={palette.light} strokeWidth=".75" opacity=".8" />
        <path d="M167 117 158 141m53-24 9 24M190 83v31" stroke={palette.light} strokeOpacity=".6" />
        <path
          d="m188 45 2-8 2 8 8 2-8 2-2 8-2-8-8-2ZM144 75l2-7 2 7 7 2-7 2-2 7-2-7-7-2ZM235 75l2-7 2 7 7 2-7 2-2 7-2-7-7-2Z"
          fill={palette.light}
        />
      </g>
      <g className="manhwa-art__dagger manhwa-art__dagger--left" transform="rotate(-35 110 251)">
        <path
          d="M110 168 119 230 114 263 110 273 105 263 102 230Z"
          fill={palette.dark}
          stroke={palette.secondary}
          strokeWidth="1.4"
        />
        <path d="M110 168V267M104 235l6 6 8-9" stroke={palette.light} strokeWidth=".8" />
        <path d="m96 267 14 6 14-6-4 12-10 4-11-4Zm10 16h8v26l-4 6-4-6Z" fill={palette.base} />
      </g>
      <g className="manhwa-art__dagger manhwa-art__dagger--right" transform="rotate(35 273 251)">
        <path
          d="M273 168 282 230 277 263 273 273 268 263 265 230Z"
          fill={palette.dark}
          stroke={palette.secondary}
          strokeWidth="1.4"
        />
        <path d="M273 168V267M267 235l6 6 8-9" stroke={palette.light} strokeWidth=".8" />
        <path d="m259 267 14 6 14-6-4 12-10 4-11-4Zm10 16h8v26l-4 6-4-6Z" fill={palette.base} />
      </g>
      <g
        className="manhwa-art__royal-cut"
        stroke={`url(#${id}-manhwa-energy)`}
        strokeLinecap="round"
      >
        <path d="M43 288Q163 89 335 57" strokeWidth="15" opacity=".08" pathLength="100" />
        <path d="M43 288Q163 89 335 57" strokeWidth="1.6" opacity=".9" pathLength="100" />
        <path d="M66 299Q178 125 343 95" strokeWidth=".6" opacity=".5" pathLength="100" />
      </g>
    </svg>
  );
}

function Dungeon({ id, palette, limited }: { id: string; palette: ArtPalette; limited: boolean }) {
  return (
    <svg
      className="manhwa-art__focal manhwa-art__portal"
      data-profile-focal="dungeon"
      viewBox="0 0 360 360"
      fill="none"
    >
      <ArtDefs id={id} palette={palette} />
      <circle cx="180" cy="175" r="174" fill={`url(#${id}-manhwa-aura)`} />
      <circle cx="180" cy="175" r="110" fill={`url(#${id}-manhwa-void)`} />
      <g className="manhwa-art__portal-depth" stroke={palette.base} strokeOpacity=".4">
        <path d="m101 98 40 43m118-43-40 43m0 69 40 43m-118-43-40 43M180 66v69m109 40h-69m-40 40v69M71 175h69" />
        <path d="m180 117 42 17 17 41-17 42-42 17-42-17-17-42 17-41Z" />
        <path d="m180 140 25 10 10 25-10 25-25 10-25-10-10-25 10-25Z" strokeOpacity=".5" />
      </g>
      <g className="manhwa-art__vortex" stroke={palette.secondary} strokeWidth="1.2">
        <path d="M107 170C80 114 169 71 213 113S186 218 155 186 191 144 198 172" opacity=".6" />
        <path d="M252 184C279 239 191 279 147 236S174 132 205 164 170 208 162 178" opacity=".45" />
        <path d="M180 99C236 79 274 169 230 211S126 182 161 152" opacity=".25" />
      </g>
      <g className="manhwa-art__portal-rim" stroke={`url(#${id}-manhwa-energy)`}>
        <circle cx="180" cy="175" r="109" strokeWidth="10" strokeOpacity=".12" />
        <circle cx="180" cy="175" r="109" strokeWidth="2.3" />
        <circle cx="180" cy="175" r="116" strokeWidth="1" strokeDasharray="53 9 1 9" />
        <circle cx="180" cy="175" r="143" strokeWidth=".7" strokeOpacity=".65" />
        <circle
          cx="180"
          cy="175"
          r="149"
          strokeWidth="3"
          strokeOpacity=".5"
          strokeDasharray=".6 14"
        />
      </g>
      <g
        className="manhwa-art__runes"
        stroke={palette.light}
        strokeWidth="1.2"
        strokeLinejoin="round"
      >
        {portalGlyphs.map(({ x, y, angle }, index) => (
          <g
            key={angle}
            transform={`translate(${x} ${y}) rotate(${angle})`}
            opacity={index % 3 ? 0.65 : 0.95}
          >
            {index % 3 === 0 ? (
              <path d="m-4 6 4-12 4 12M-2 1h5M0-6v-3" />
            ) : index % 3 === 1 ? (
              <path d="M-4-6H4L-4 6H4M0-6V6" />
            ) : (
              <path d="m0-7 5 5-5 9-5-9ZM0-7V7" />
            )}
          </g>
        ))}
      </g>
      <path
        d="m67 32 16 22-9 27 10 13-21 10m224 170-18 10 7 17-19 18m54-194 16 9-12 19 13 17m-95-143 6 11-8 10"
        stroke={palette.base}
        strokeOpacity=".75"
        strokeWidth="1.3"
      />
      <g
        fill={palette.secondary}
        fillOpacity=".55"
        stroke={palette.light}
        strokeWidth=".6"
        strokeOpacity=".6"
      >
        <path className="manhwa-art__shard" d="m54 120 8 23-18 12Z" />
        <path className="manhwa-art__shard manhwa-art__shard--second" d="m300 240 15 17-18 8Z" />
        {!limited && (
          <>
            <path className="manhwa-art__shard" d="m89 292 14 6-9 13Z" />
            <path className="manhwa-art__shard manhwa-art__shard--second" d="m282 45 12 7-9 10Z" />
          </>
        )}
      </g>
      <g className="manhwa-art__portal-sparks" fill={palette.light}>
        <circle cx="83" cy="144" r="2.5" />
        <circle cx="222" cy="77" r="1.8" />
        <circle cx="280" cy="208" r="2" />
        <circle cx="137" cy="273" r="1.5" />
      </g>
    </svg>
  );
}

function Dragon({ id, palette }: { id: string; palette: ArtPalette }) {
  return (
    <svg
      className="manhwa-art__focal manhwa-art__dragon"
      data-profile-focal="dragon"
      viewBox="0 0 360 390"
      fill="none"
    >
      <ArtDefs id={id} palette={palette} />
      <ellipse cx="232" cy="175" rx="152" ry="182" fill={`url(#${id}-manhwa-aura)`} />
      <g className="manhwa-art__dragon-spirit">
        <path
          d="M184 372C252 343 114 297 212 264S330 238 306 195 191 211 190 154C188 120 228 114 251 120"
          stroke={palette.base}
          strokeWidth="36"
          strokeOpacity=".1"
          strokeLinecap="round"
        />
        <path
          d="M184 372C252 343 114 297 212 264S330 238 306 195 191 211 190 154C188 120 228 114 251 120"
          stroke={palette.dark}
          strokeWidth="24"
          strokeLinecap="round"
        />
        <path
          d="M184 372C252 343 114 297 212 264S330 238 306 195 191 211 190 154C188 120 228 114 251 120"
          stroke={`url(#${id}-manhwa-energy)`}
          strokeWidth="20"
          strokeOpacity=".55"
          strokeLinecap="round"
        />
        <path
          d="M184 372C252 343 114 297 212 264S330 238 306 195 191 211 190 154C188 120 228 114 251 120"
          stroke={palette.light}
          strokeWidth="1.3"
          strokeOpacity=".7"
        />
        <path
          d="m213 339-1-9m-23-7 6-8m-17-10 10-4m-5-17 10 3m7-20 6 8m9-18 6 9m17-17 3 10m21-17 2 11m25-20-1 12m22-24-4 11m12-29-8 8m2-29-10 4m-6-23-6 10m-22-12-1 11m-23-10 3 11m-25-12 6 9m-25-18 10 5m-21-26 11 1m-15-24 11-3m-7-22 10 6m6-22 6 9m17-16 2 10"
          stroke={palette.light}
          strokeOpacity=".5"
          strokeWidth="1"
        />
        <path
          d="m171 307-9-8 10-8-8-8 13-3-3-11 15 1 3-13 11 5m70-74 7-14 9 11 11-8 2 13 13 1-3 14 11 8-9 10 6 13-14 3m-126-66-14-6 9-10-11-8 12-8-7-11 16-3 1-12 15 3"
          stroke={palette.secondary}
          strokeWidth="1.2"
          strokeLinejoin="round"
          fill={palette.base}
          fillOpacity=".18"
        />
        <path
          d="m242 252-16 20-22 3-9 11m31-14-5 13m5-14 13 6m41-67-4 13-15 6-8 11m8-11 3 11m0-13 11 5"
          stroke={palette.secondary}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <g className="manhwa-art__dragon-head">
          <path
            d="m229 123-19-16 7-12-5-14 17 1 9-15 23 4 9 15 21 5 8 13-22 5-12 16-22 8Z"
            fill={palette.dark}
            stroke={palette.secondary}
            strokeWidth="1.6"
          />
          <path
            d="m228 86 7-24-9-22 16 11 3-19 5 32m11 10 17-18 3-20 6 19 16-6-11 16-25 18"
            fill="none"
            stroke={palette.secondary}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="m223 83 10 6-8 9 12 1-8 12 14 1-6 14m18-54 3 13 13 4-9 7 12 5-9 9"
            stroke={palette.light}
            strokeWidth="1.2"
            strokeOpacity=".65"
          />
          <path d="m258 90 11 3-6 5-7-2Z" fill={palette.light} />
          <path d="m284 96 6 3-6 2" stroke={palette.light} strokeWidth="1.5" />
          <path d="m272 109 9-2-4 12-10 2-13-2" stroke={palette.secondary} strokeWidth="1.4" />
          <path d="m272 109 3 6 3-8m-15 13 3-6 3 7" stroke={palette.light} strokeWidth="1.1" />
          <path
            className="manhwa-art__whisker"
            d="M291 104C323 80 345 111 316 123S319 148 340 143M271 113C297 129 276 151 306 161M240 82C211 39 190 67 207 87"
            stroke={palette.secondary}
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <path
            d="M233 106Q212 108 205 137M240 118Q214 136 221 161M218 88Q199 83 197 66"
            stroke={palette.base}
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
      </g>
      <g
        className="manhwa-art__dragon-breath"
        fill={palette.base}
        fillOpacity=".18"
        stroke={palette.secondary}
        strokeOpacity=".65"
        strokeWidth=".8"
      >
        <path d="M290 110C314 104 320 122 342 101L334 121 360 117 342 139 365 140C332 159 322 120 290 110Z" />
        <path
          d="M295 112C321 117 324 136 350 133"
          fill="none"
          stroke={palette.light}
          strokeWidth="1.2"
        />
      </g>
      <path
        className="manhwa-art__dragon-current"
        d="M345 35C318-2 191 14 159 94S153 232 276 253 294 343 200 380"
        stroke={palette.secondary}
        strokeWidth="1.2"
        strokeDasharray="30 18 2 12"
        opacity=".55"
      />
    </svg>
  );
}

/** Original, code-drawn profile illustrations. No external assets or animation timers. */
export function ManhwaProfileArtwork({
  variant,
  id,
  palette,
  limited,
  compact,
  still,
}: ManhwaProfileArtworkProps) {
  return (
    <div
      className={`manhwa-art manhwa-art--${variant}${compact ? " manhwa-art--compact" : ""}${still ? " manhwa-art--still" : ""}`}
      data-manhwa-art={variant}
    >
      <svg
        className="manhwa-art__atmosphere"
        viewBox="0 0 640 320"
        preserveAspectRatio="none"
        fill="none"
      >
        <path
          className="manhwa-art__edge-flow"
          d="M-20 316C133 253 303 359 469 301S585 251 670 268"
          stroke={palette.base}
          strokeWidth="18"
          opacity=".065"
        />
        <path
          className="manhwa-art__edge-flow"
          d="M-20 316C133 253 303 359 469 301S585 251 670 268"
          stroke={palette.secondary}
          strokeWidth="1"
          opacity=".35"
        />
        {variant === "monarch" && (
          <g className="manhwa-art__cross-slash" stroke={palette.secondary}>
            <path d="M-50 235 680-12" strokeWidth="7" opacity=".08" pathLength="100" />
            <path d="M-50 235 680-12" strokeWidth="1.5" opacity=".7" pathLength="100" />
            <path d="M292 343 685 26" strokeWidth=".8" opacity=".6" pathLength="100" />
          </g>
        )}
        {variant === "dragon" && (
          <path
            className="manhwa-art__edge-flow"
            d="M380-9C273 53 376 99 320 137S130 123-21 185"
            stroke={palette.base}
            strokeWidth="1.2"
            opacity=".3"
          />
        )}
      </svg>
      {variant === "shadow-army" && <ShadowArmy id={id} palette={palette} limited={limited} />}
      {variant === "monarch" && <Monarch id={id} palette={palette} />}
      {variant === "dungeon" && <Dungeon id={id} palette={palette} limited={limited} />}
      {variant === "dragon" && <Dragon id={id} palette={palette} />}
      {soulPositions.slice(0, limited ? 3 : 8).map(([x, y], index) => (
        <span
          key={index}
          className={`manhwa-art__soul${index % 3 === 0 ? " manhwa-art__soul--diamond" : ""}`}
          style={
            {
              left: `${x}%`,
              top: `${y}%`,
              "--soul-delay": `${index * -1.4}s`,
              "--soul-drift": `${index % 2 ? -17 : 13}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
