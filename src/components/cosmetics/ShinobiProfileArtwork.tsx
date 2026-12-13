import type { CSSProperties } from "react";
import type { cosmeticPalette } from "@/lib/cosmetic-art";
import type { ShinobiProfileStyle } from "@/lib/profile-effects";
import "./shinobi-profile-effects.css";

type ArtworkProps = {
  variant: ShinobiProfileStyle;
  id: string;
  palette: ReturnType<typeof cosmeticPalette>;
  limited: boolean;
  compact: boolean;
  still: boolean;
};

const lightning =
  "M662 3L610 21 607 31 583 37 591 44 557 53 550 68 524 76 538 81 507 92 510 105 483 109 474 120 448 130 468 140 409 149 402 162 376 172 385 178 356 189 350 201 315 208 329 223 301 239 285 242 275 261 237 268 246 276 199 297 189 312 151 329";
const lightningBranches = [
  "M550 68L523 63 514 52 488 50 501 43 471 27 468 16 438-6M488 50L463 47 456 39 417 34",
  "M510 105L534 113 548 109 556 121 581 131 572 138 611 148 620 157 655 168M581 131L602 128 614 135 638 133",
  "M448 130L414 125 398 110 368 112 381 100 327 85 326 76 302 72 280 47 253 52 219 32M327 85L289 82 280 91 242 84 211 90",
  "M350 201L379 211 392 228 407 227 426 251 440 252 455 273 470 279M407 227L436 224 456 237 490 239",
  "M301 239L278 235 271 224 255 224 238 202 225 205 202 185 167 172",
] as const;

const tails = [
  "M194 237C137 217 85 266 26 235C77 243 87 196 132 204C164 207 181 222 194 237Z",
  "M190 230C145 214 89 209 34 169C77 186 86 141 128 169C159 190 175 215 190 230Z",
  "M191 224C145 190 93 173 69 113C108 156 119 111 148 146C170 173 181 208 191 224Z",
  "M197 220C170 174 124 147 113 66C138 124 166 84 179 132C187 162 194 200 197 220Z",
  "M204 220C189 169 172 118 174 36C193 99 224 79 222 125C220 164 209 195 204 220Z",
  "M213 221C218 168 226 113 241 42C248 96 276 97 261 139C246 175 223 205 213 221Z",
  "M221 225C245 177 262 128 291 84C278 128 313 146 288 173C263 198 235 213 221 225Z",
  "M226 231C264 194 286 175 318 151C301 188 330 210 290 220C266 225 242 228 226 231Z",
  "M227 239C276 230 305 225 329 226C307 243 304 267 278 258C259 252 243 243 227 239Z",
] as const;

function Paints({ id, palette }: Pick<ArtworkProps, "id" | "palette">) {
  return (
    <defs>
      <linearGradient id={`${id}-shinobi-ink`} x1=".18" y1="1" x2=".82" y2="0">
        {palette.stops.map((color, index) => (
          <stop
            key={`${color}-${index}`}
            offset={`${(index / (palette.stops.length - 1)) * 100}%`}
            stopColor={color}
          />
        ))}
      </linearGradient>
      <radialGradient id={`${id}-shinobi-field`}>
        <stop stopColor={palette.base} stopOpacity=".35" />
        <stop offset=".54" stopColor={palette.secondary} stopOpacity=".12" />
        <stop offset="1" stopColor={palette.base} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-shinobi-core`} cx=".43" cy=".36">
        <stop stopColor={palette.light} stopOpacity=".8" />
        <stop offset=".18" stopColor={palette.light} stopOpacity=".3" />
        <stop offset=".55" stopColor={palette.base} stopOpacity=".44" />
        <stop offset=".87" stopColor={palette.secondary} stopOpacity=".12" />
        <stop offset="1" stopColor={palette.light} stopOpacity=".65" />
      </radialGradient>
      <linearGradient id={`${id}-shinobi-tail`} x1=".5" y1="1" x2=".5" y2="0">
        <stop stopColor={palette.dark} stopOpacity=".08" />
        <stop offset=".35" stopColor={palette.base} stopOpacity=".42" />
        <stop offset=".78" stopColor={palette.secondary} stopOpacity=".72" />
        <stop offset="1" stopColor={palette.light} stopOpacity=".9" />
      </linearGradient>
    </defs>
  );
}

/** Original vector scenes; the parent owns visibility, motion preferences and colors. */
export function ShinobiProfileArtwork({
  variant,
  id,
  palette,
  limited,
  compact,
  still,
}: ArtworkProps) {
  const ink = `url(#${id}-shinobi-ink)`;
  const field = `url(#${id}-shinobi-field)`;
  const tail = `url(#${id}-shinobi-tail)`;
  const focalId = `${id}-focal`;
  const focalInk = `url(#${focalId}-shinobi-ink)`;
  const focalField = `url(#${focalId}-shinobi-field)`;
  const focalCore = `url(#${focalId}-shinobi-core)`;
  const focalTail = `url(#${focalId}-shinobi-tail)`;
  return (
    <div
      className={`shinobi-art shinobi-art--${variant}${limited ? " shinobi-art--limited" : ""}${compact ? " shinobi-art--compact" : ""}`}
      data-artwork-family="shinobi"
      data-artwork-still={still || undefined}
    >
      <svg
        className="shinobi-art__stage"
        viewBox="0 0 640 320"
        preserveAspectRatio="none"
        fill="none"
      >
        <Paints id={id} palette={palette} />
        <ellipse cx="581" cy={variant === "kitsune" ? 152 : 43} rx="241" ry="211" fill={field} />
        {variant === "storm" && (
          <>
            <g className="shinobi-art__storm-bed" stroke={ink} strokeLinejoin="bevel">
              <path d={lightning} strokeWidth="10" opacity=".1" />
              <path d={lightning} strokeWidth="1.5" opacity=".72" />
              {lightningBranches.slice(0, limited ? 3 : 5).map((d, i) => (
                <path key={d} d={d} strokeWidth={i % 2 ? 0.75 : 1.1} opacity=".42" />
              ))}
            </g>
            <g className="shinobi-art__strike" strokeLinecap="round" strokeLinejoin="bevel">
              <path
                className="shinobi-art__strike-glow"
                d={lightning}
                pathLength="100"
                stroke={palette.base}
                strokeWidth="10"
              />
              <path
                className="shinobi-art__strike-core"
                data-motion-layer="storm-strike"
                d={lightning}
                pathLength="100"
                stroke={palette.light}
                strokeWidth="1.75"
              />
              {!limited && (
                <path
                  className="shinobi-art__surge"
                  d={lightning}
                  pathLength="100"
                  stroke={palette.light}
                  strokeWidth="3"
                />
              )}
              {lightningBranches.slice(0, limited ? 2 : 5).map((d, i) => (
                <path
                  className="shinobi-art__strike-branch"
                  key={d}
                  d={d}
                  pathLength="100"
                  stroke={palette.secondary}
                  strokeWidth="1"
                  style={{ "--arc-delay": `${i * 0.035}s` } as CSSProperties}
                />
              ))}
            </g>
            <g className="shinobi-art__storm-scars" stroke={ink} opacity=".65" strokeWidth=".75">
              <path d="M0 22H92L105 33H183L196 25H230M0 29H83L96 40H156" />
              <path d="M436 320L450 305H516L534 292H640M476 320L491 311H530L549 298H640" />
            </g>
          </>
        )}
        {variant === "chakra" && (
          <>
            <g className="shinobi-art__wind" stroke={ink} strokeLinecap="round">
              <path
                d="M664 86C569-37 455-1 429 71C407 133 480 166 555 145C629 124 641 62 596 34"
                strokeWidth="2.8"
                opacity=".5"
              />
              <path
                d="M652 103C571-12 470 1 445 70C419 144 524 171 605 125"
                strokeWidth=".8"
                opacity=".8"
              />
              <path
                d="M669 135C555 259 453 252 403 205C347 153 431 115 479 151C524 185 479 220 445 200"
                strokeWidth="1"
                opacity=".45"
              />
              <path d="M648 149C541 272 460 267 405 224" strokeWidth="8" opacity=".08" />
            </g>
            <g
              className="shinobi-art__wind shinobi-art__wind--second"
              stroke={ink}
              strokeLinecap="round"
            >
              <path
                d="M-36 312C41 247 105 304 184 312S297 346 345 315"
                strokeWidth="1.5"
                opacity=".72"
              />
              <path
                d="M-23 321C56 261 103 311 179 319M382 34C300-9 208 34 134 3"
                strokeWidth=".75"
                opacity=".45"
              />
              <path
                d="M517 10L540 2M570 286L606 260M467 298L489 291"
                strokeWidth="1.5"
                opacity=".75"
              />
            </g>
          </>
        )}
        {variant === "kitsune" && (
          <>
            <ellipse cx="547" cy="320" rx="278" ry="130" fill={field} />
            <g className="shinobi-art__hearth" fill={tail} stroke={ink} strokeWidth=".6">
              <path
                d="M-16 324C32 297 3 272 46 240C28 273 78 272 66 299C106 281 103 264 117 242C112 285 156 301 197 325Z"
                opacity=".6"
              />
              <path
                d="M351 325C415 293 391 261 442 236C420 278 481 268 477 218C514 257 503 281 555 265C566 253 573 228 570 205C607 235 611 272 657 246V325Z"
                opacity=".55"
              />
              <path
                d="M370 326C429 305 426 278 446 265M488 321C531 303 528 278 548 262M28 316C48 307 56 290 55 282"
                fill="none"
                stroke={palette.light}
                strokeWidth=".9"
                opacity=".8"
              />
            </g>
          </>
        )}
        {variant === "crimson" && (
          <>
            <g className="shinobi-art__crimson-cuts" stroke={ink} strokeLinecap="round">
              <path d="M672 75L399 31 456 52 317 32" strokeWidth="1.4" opacity=".65" />
              <path d="M671 86L426 47" strokeWidth="7" opacity=".1" />
              <path d="M647 254L464 301 493 281 344 318" strokeWidth="1.4" opacity=".6" />
              <path d="M638 263L484 303" strokeWidth="7" opacity=".08" />
              <path d="M-12 286L112 269 91 284 193 279" strokeWidth=".9" opacity=".5" />
            </g>
            <path
              className="shinobi-art__crimson-sweep"
              d="M678 115C579 115 467 146 369 157C231 173 153 155 74 170"
              pathLength="100"
              stroke={palette.light}
              strokeWidth="1"
            />
            <g stroke={palette.secondary} opacity=".6" strokeWidth=".7">
              <path d="M639 202L602 220 618 237M585 270L570 282 577 298M13 18L29 31 16 48M47 13L64 28" />
              <path d="M593 231L599 227 603 234 598 241Z" fill={palette.base} />
            </g>
          </>
        )}
      </svg>

      <div className="shinobi-art__focal" data-profile-focal>
        <svg
          viewBox={variant === "kitsune" ? "0 0 360 360" : "0 0 320 320"}
          fill="none"
          preserveAspectRatio="xMidYMid meet"
        >
          <Paints id={focalId} palette={palette} />
          {variant === "storm" && (
            <>
              <circle cx="172" cy="143" r="120" fill={focalField} />
              <g
                className="shinobi-art__storm-charge"
                stroke={focalInk}
                strokeWidth=".8"
                opacity=".75"
              >
                <path d="M80 97A105 105 0 0 1 262 77M266 206A105 105 0 0 1 97 236" />
                <path
                  d="M102 82A89 89 0 0 1 245 91M250 201A89 89 0 0 1 117 221"
                  strokeDasharray="3 12 16 8"
                />
                {Array.from({ length: limited ? 8 : 12 }, (_, i) => (
                  <path
                    key={i}
                    d="M172 27V35M168 29L172 24 176 29"
                    transform={`rotate(${i * (limited ? 45 : 30)} 172 143)`}
                  />
                ))}
              </g>
              <g className="shinobi-art__storm-sigil" strokeLinejoin="miter">
                <path
                  d="M209 48L157 117 183 114 132 174 166 160 122 242 211 137 177 143 221 91 193 94Z"
                  fill={focalInk}
                  fillOpacity=".16"
                  stroke={palette.base}
                  strokeWidth="7"
                  strokeOpacity=".16"
                />
                <path
                  d="M209 48L157 117 183 114 132 174 166 160 122 242 211 137 177 143 221 91 193 94Z"
                  fill={focalInk}
                  fillOpacity=".61"
                  stroke={palette.light}
                  strokeWidth="1.5"
                />
                <path
                  d="M209 48L172 109 193 104 150 162 181 150 122 242 166 160 132 174 183 114 157 117Z"
                  fill={palette.light}
                  opacity=".73"
                />
                <path
                  d="M165 130L128 111 139 92 98 74M192 146L235 158 226 180 267 194M151 198L116 207 122 228 89 245"
                  stroke={palette.secondary}
                  strokeWidth="1.1"
                />
              </g>
              <g className="shinobi-art__charge-sparks" fill={palette.light}>
                <path d="M114 61l2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM263 141l2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM98 172l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z" />
              </g>
            </>
          )}

          {variant === "chakra" && (
            <>
              <circle cx="162" cy="158" r="147" fill={focalField} />
              <g className="shinobi-art__chakra-orbit" stroke={focalInk} strokeLinecap="round">
                <path
                  d="M44 182C17 87 104 24 201 53C291 80 294 177 211 228C124 280 34 242 44 182Z"
                  strokeWidth="1.3"
                  opacity=".8"
                />
                <path
                  d="M29 159C48 73 137 40 218 80C288 114 272 225 189 245C106 264 45 203 29 159Z"
                  strokeWidth=".6"
                  opacity=".6"
                />
                <path
                  d="M43 119C83 43 221 35 275 126M60 229C118 280 240 251 269 194"
                  strokeWidth="3.5"
                  opacity=".25"
                />
                <path
                  d="M76 72L92 62M249 239L237 249M30 195L25 178"
                  stroke={palette.light}
                  strokeWidth="2"
                />
              </g>
              <circle
                cx="160"
                cy="158"
                r="77"
                fill={focalCore}
                stroke={palette.light}
                strokeOpacity=".8"
                strokeWidth="1"
              />
              <circle
                cx="160"
                cy="158"
                r="81"
                stroke={palette.base}
                strokeWidth="3"
                opacity=".35"
              />
              <g
                className="shinobi-art__chakra-filaments"
                stroke={palette.light}
                strokeWidth=".9"
                opacity=".82"
              >
                {[0, 60, 120, 180, 240, 300].map((angle) => (
                  <path
                    key={angle}
                    d="M160 83C214 99 227 165 181 190C142 214 105 176 123 144C137 119 177 128 176 151C176 171 151 174 149 159"
                    transform={`rotate(${angle} 160 158)`}
                  />
                ))}
              </g>
              <g className="shinobi-art__chakra-ribbons" fill={palette.light} fillOpacity=".13">
                {[0, 120, 240].map((angle) => (
                  <path
                    key={angle}
                    d="M160 81C224 97 237 166 192 204C217 154 182 105 132 110C143 96 149 89 160 81Z"
                    transform={`rotate(${angle} 160 158)`}
                  />
                ))}
              </g>
              <g className="shinobi-art__chakra-core" stroke={palette.light}>
                <ellipse
                  cx="160"
                  cy="158"
                  rx="63"
                  ry="22"
                  transform="rotate(-28 160 158)"
                  strokeWidth=".6"
                  opacity=".7"
                />
                <ellipse
                  cx="160"
                  cy="158"
                  rx="24"
                  ry="65"
                  transform="rotate(-28 160 158)"
                  strokeWidth=".6"
                  opacity=".55"
                />
                <circle
                  cx="160"
                  cy="158"
                  r="5"
                  fill={palette.light}
                  fillOpacity=".8"
                  strokeWidth="0"
                />
              </g>
            </>
          )}

          {variant === "kitsune" && (
            <>
              <ellipse cx="203" cy="174" rx="156" ry="161" fill={focalField} />
              <g
                className="shinobi-art__tails"
                fill={focalTail}
                stroke={focalInk}
                strokeWidth=".8"
                strokeLinejoin="round"
              >
                {tails.map((d, i) => (
                  <path
                    className={`shinobi-art__tail shinobi-art__tail--${i % 3}`}
                    key={d}
                    d={d}
                    style={{ animationDelay: `${-i * 0.7}s` }}
                  />
                ))}
              </g>
              <g className="shinobi-art__fox" strokeLinejoin="round">
                <path
                  d="M167 207L149 151 188 174 210 166 249 144 233 208 225 246 201 269 177 247Z"
                  fill={palette.dark}
                  fillOpacity=".86"
                  stroke={palette.secondary}
                  strokeWidth="1.4"
                />
                <path
                  d="M167 207L160 174 184 187M233 208L239 168 218 186"
                  fill={focalInk}
                  fillOpacity=".65"
                  stroke={palette.light}
                  strokeWidth=".7"
                />
                <path
                  d="M179 193L190 204 183 214 196 233 202 249 211 231 222 213 213 202 225 190M202 179L196 197 202 209 209 197Z"
                  fill={focalTail}
                  stroke={palette.light}
                  strokeWidth=".65"
                  strokeOpacity=".7"
                />
                <path
                  className="shinobi-art__fox-eyes"
                  d="M170 216L190 222 181 228ZM232 214L213 222 224 226Z"
                  fill={palette.light}
                />
                <path
                  d="M198 248L203 251 208 246M173 234L184 238M172 240L185 244M229 231L219 236M229 238L217 243"
                  stroke={palette.secondary}
                  strokeWidth=".9"
                />
              </g>
              <g stroke={palette.light} strokeWidth=".6" opacity=".6">
                <path d="M168 105C181 136 173 159 184 179M250 110C246 146 225 154 224 178M98 158C123 169 133 190 157 196M276 195L249 208" />
              </g>
            </>
          )}

          {variant === "crimson" && (
            <>
              <circle cx="161" cy="151" r="144" fill={focalField} />
              <g className="shinobi-art__eye-seal" stroke={focalInk} strokeWidth=".9" opacity=".72">
                <circle cx="160" cy="151" r="112" strokeDasharray="128 23 34 23" />
                <circle cx="160" cy="151" r="104" strokeDasharray="2 8" strokeWidth="2" />
                {[0, 60, 120, 180, 240, 300].map((angle) => (
                  <path
                    key={angle}
                    d="M154 26L160 16 166 26 160 34ZM148 35H172"
                    transform={`rotate(${angle} 160 151)`}
                  />
                ))}
              </g>
              <path
                d="M33 151C78 82 232 77 288 151C232 227 84 222 33 151Z"
                fill={palette.dark}
                fillOpacity=".6"
                stroke={palette.base}
                strokeWidth="9"
                strokeOpacity=".12"
              />
              <path
                d="M33 151C78 82 232 77 288 151C232 227 84 222 33 151Z"
                fill={palette.dark}
                fillOpacity=".6"
                stroke={focalInk}
                strokeWidth="1.4"
              />
              <path
                d="M46 151C102 104 221 104 274 151M52 163C103 197 222 198 273 161"
                stroke={palette.light}
                strokeOpacity=".5"
                strokeWidth=".65"
              />
              <circle
                cx="160"
                cy="151"
                r="53"
                fill={focalCore}
                stroke={palette.base}
                strokeWidth="1.5"
              />
              <circle
                cx="160"
                cy="151"
                r="41"
                stroke={palette.light}
                strokeOpacity=".42"
                strokeWidth=".7"
              />
              <g
                className="shinobi-art__eye-wheel"
                fill={palette.dark}
                stroke={palette.light}
                strokeWidth=".45"
                strokeOpacity=".6"
              >
                {[0, 120, 240].map((angle) => (
                  <path
                    key={angle}
                    d="M157 110C141 104 132 118 140 127C147 136 159 129 157 122C168 126 175 122 180 114C171 120 166 112 157 110Z"
                    transform={`rotate(${angle} 160 151)`}
                  />
                ))}
              </g>
              <circle
                cx="160"
                cy="151"
                r="13"
                fill={palette.dark}
                stroke={palette.light}
                strokeOpacity=".7"
                strokeWidth=".6"
              />
              <path
                className="shinobi-art__eye-glint"
                d="M158 137L161 148 172 151 161 154 158 165 155 154 144 151 155 148Z"
                fill={palette.light}
                opacity=".8"
              />
              <path
                d="M64 148L24 142M255 149L298 140M259 157L291 168"
                stroke={palette.light}
                strokeWidth=".7"
                opacity=".75"
              />
            </>
          )}
        </svg>
      </div>

      {(variant === "storm" || variant === "chakra" || variant === "kitsune") &&
        Array.from({ length: limited ? 4 : 9 }, (_, index) => (
          <span
            key={index}
            className={`shinobi-art__particle shinobi-art__particle--${variant}`}
            style={
              {
                right: `${5 + index * 6.5}%`,
                bottom: `${3 + (index % 3) * 12}%`,
                "--particle-delay": `${-index * 1.2}s`,
                "--particle-drift": `${index % 2 ? -23 : 16}px`,
              } as CSSProperties
            }
          />
        ))}
    </div>
  );
}
