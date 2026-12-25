import { isFilm } from "@/lib/supreme";
import { FilmEntrance } from "./FilmEntrance";
import { SupremeOpening } from "./SupremeArt";
import { useId, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { relicKinds, type Entrance } from "@/lib/frame-style";
import { RelicBurst } from "./RelicArt";

export type ImpactOrigin = { host: HTMLElement; x: number; y: number; size: number };
const star = "M0-16 2-3 11 0 2 3 0 16-2 3-11 0-2-3Z";
const sides = [-1, 1];

function Emblem({ kind, paint, lite }: { kind: Entrance | "star"; paint: string; lite: boolean }) {
  if (isFilm(kind)) return null;
  switch (kind) {
    case "divine":
    case "phoenix":
      return (
        <>
          {sides.map((side) => (
            <g key={side} transform={"scale(" + side + " 1) translate(58 -9)"}>
              <g className="impact-plume" fill={paint} stroke="#fff7d6" strokeWidth=".8">
                {Array.from({ length: 7 }, (_, i) => (
                  <g key={i} transform={"rotate(" + i * 10 + ") scale(" + (1 - i * 0.073) + ")"}>
                    <path
                      className="impact-feather"
                      style={{ animationDelay: i * 16 + "ms" }}
                      d={
                        kind === "divine"
                          ? "M0 0Q18-56 74-86L139-139Q129-98 95-78L112-81Q78-49 52-40L64-41Q26-8 0 0"
                          : "M0 0C14-79 101-40 109-142Q133-114 107-72L150-112C108-8 47-66 0 0"
                      }
                    />
                    <path d="M1 0Q42-57 98-85" fill="none" opacity=".72" />
                  </g>
                ))}
              </g>
            </g>
          ))}
          <ellipse cy="-92" rx="56" ry="11" stroke={paint} strokeWidth="3" />
        </>
      );
    case "shadow":
      return (
        <>
          {sides.map((side) => (
            <g key={side} transform={"scale(" + side + " 1)"}>
              <path
                d="M-3-70Q20-124 110-142L76-109 134-125 84-80 105-81Q54-39 13-57Z"
                fill="#180d33"
                stroke={paint}
                strokeWidth="2"
              />
              <path d="M14-72 87-103 55-70 25-65Z" fill={paint} />
              <path fill="white" d="M27-76 60-88 32-72Z" />
              <path
                d="M40-55L81-45 72-32 118-14 99-7 153 35M86-29L140-35 133-47 190-68"
                stroke={paint}
                strokeWidth="3"
              />
            </g>
          ))}
        </>
      );
    case "swords":
      return (
        <>
          {[-35, -19, 28].map((angle, i) => (
            <g
              key={angle}
              transform={"rotate(" + angle + ") translate(0 " + (i === 1 ? -85 : 78) + ")"}
            >
              <path
                className="impact-slice"
                style={{ animationDelay: i * 65 + "ms" }}
                d="M-440 0Q-24-3 61-15L440 0 64 2 -21 10Z"
                fill={paint}
              />
            </g>
          ))}
        </>
      );
    case "void":
      return (
        <>
          {[-26, 16, 62].map((angle) => (
            <g key={angle} transform={"rotate(" + angle + ") scale(1 .42)"}>
              <circle
                className="impact-orbit"
                r="148"
                stroke={paint}
                strokeWidth="6"
                strokeDasharray="238 12 45 27"
              />
            </g>
          ))}
        </>
      );
    case "ruby":
      return (
        <>
          {sides.map((s) => (
            <g key={s} transform={"scale(" + s + " 1)"}>
              <path
                fill={paint}
                stroke="#ffe6a3"
                d="M31 67L117 99 81 39 143 20 85 6 106-89 64-45 75 0 55 48Z"
              />
              <path fill="#460d27" d="M81 39L117 99 70 54ZM85 6L106-89 76-7Z" />
            </g>
          ))}
          <path d="M-65-55Q0-182 65-55Q0-116-65-55" fill={paint} />
        </>
      );
    case "rosal":
    case "glacio":
    case "fenix":
    case "jubileu":
    case "sol":
    case "lua":
    case "nox":
      return <SupremeOpening house={kind} paint={paint} lite={lite} />;
    case "star":
      return (
        <g fill={paint} stroke="#fffaec">
          {Array.from({ length: 8 }, (_, i) => (
            <path
              key={i}
              d={star}
              transform={
                "rotate(" + 45 * i + ") translate(0 -94) scale(" + (i % 2 ? 0.7 : 1.45) + ")"
              }
            />
          ))}
        </g>
      );
    default:
      return <RelicBurst kind={kind} lite={lite} />;
  }
}

export function ProfileImpact({
  origin,
  kind = "star",
  color,
  lite,
}: {
  origin: ImpactOrigin;
  kind?: Entrance | "star" | undefined;
  color?: string | undefined;
  lite: boolean;
}) {
  const id = "entry" + useId().replace(/[^a-z0-9]/gi, "");
  if (isFilm(kind))
    return createPortal(<FilmEntrance film={kind} origin={origin} lite={lite} />, origin.host);
  const paint = "url(#" + id + ")";
  const count = lite ? 8 : relicKinds.some((key) => key === kind) ? 16 : 24;
  return createPortal(
    <div
      aria-hidden="true"
      className="ceremony-entrance"
      data-arrival={kind}
      data-lite={lite}
      style={
        {
          color: color ?? "#c4a2ff",
          "--entry-x": origin.x + "px",
          "--entry-y": origin.y + "px",
          "--portrait": origin.size + "px",
        } as CSSProperties
      }
    >
      <div className="impact-origin">
        <div className="impact-halo" />
        <div className="impact-front" />
        <svg className="impact-art" viewBox="-160 -160 320 320" fill="none">
          <defs>
            <linearGradient id={id} x1="0%" y1="100%" x2="75%" y2="0%">
              <stop stopColor="currentColor" stopOpacity=".3" />
              <stop offset=".36" stopColor="currentColor" />
              <stop offset=".62" stopColor="#fffbed" />
              <stop offset=".83" stopColor="currentColor" />
              <stop offset="1" stopColor="#fffbed" />
            </linearGradient>
          </defs>
          <circle r="70" stroke={paint} strokeWidth="2" />
          <circle
            className="impact-orbit"
            r="77"
            stroke={paint}
            strokeWidth="4"
            strokeDasharray="39 5 3 7"
          />
          <Emblem kind={kind} paint={paint} lite={lite} />
        </svg>
        {Array.from({ length: count }, (_, i) => (
          <div
            className="impact-ray"
            key={i}
            style={{ transform: "rotate(" + ((i * 360) / count + (i % 3) * 2) + "deg)" }}
          >
            <i
              style={
                {
                  "--reach": i % 3 === 0 ? "22vmax" : i % 3 === 1 ? "12vmax" : "34vmax",
                  animationDelay: ((i * 37) % 124) + "ms",
                } as CSSProperties
              }
            />
          </div>
        ))}
      </div>
    </div>,
    origin.host,
  );
}
