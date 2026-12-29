import { usePerformance } from "@/components/PerformanceProvider";
import { useId, type CSSProperties, type ReactNode } from "react";
import { regalia } from "./regalia";
import { memberStyle, type MemberStyle, type PremiumIdentity } from "@/lib/premium/identity";
import "./member.css";

const spark = "M0-6 1.3-1.4 5 0 1.3 1.4 0 6-1.3 1.4-5 0-1.3-1.4Z";
const sides = {
  royal: "M-18 40Q-43 38-50 10L-42 18-51-7-44-1-47-24Q-40-18-39-10L-40 6Q-38 28-18 40Z",
  abyss: "M-40-27Q-59 2-38 30Q-29 42-11 41Q-42 32-43 10Q-48-9-40-27Z",
  aurora: "M-18 40Q-47 38-49 8L-39 20Q-52 6-46-12L-41 2Q-45-23-32-34Q-41-12-37 13Q-34 28-18 40Z",
  sunshine: "M-15 40Q-43 42-51 18L-40 24Q-52 14-53 1L-43 11Q-54-3-52-21Q-48-13-39-9Q-39 23-15 40Z",
  eclipse:
    "M-20 37Q-50 38-48 9L-42 18-52-11-44-5Q-49-27-30-40L-37-25-24-32-32-17-40-5Q-39 24-20 37Z",
  celestial: "M-15 41Q-57 26-41-21Q-45-8-36-19Q-45-4-38 10Q-36 30-15 41Z",
};

export function MemberFrame({
  design,
  paused = false,
  compact = false,
}: {
  design: MemberStyle;
  paused?: boolean;
  compact?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const { color, light, dark, metal } = regalia[design];
  const gem = "url(#" + id + "g)",
    gold = "url(#" + id + "m)";
  const sun = design === "sunshine",
    flower = design === "celestial",
    moon = design === "abyss";
  return (
    <svg
      aria-hidden
      className="member-frame"
      data-paused={paused}
      data-design={design}
      viewBox="-50 -50 100 100"
      fill="none"
      strokeLinejoin="round"
    >
      <defs>
        <linearGradient id={id + "m"} x1="0" y1="0" x2="0.8" y2="1">
          <stop stopColor={light} />
          <stop offset=".23" stopColor={metal} />
          <stop offset=".38" stopColor={dark} />
          <stop offset=".57" stopColor={light} />
          <stop offset=".79" stopColor={metal} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
        <linearGradient id={id + "g"} x2=".25" y2="1">
          <stop stopColor={light} />
          <stop offset=".4" stopColor={color} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
      </defs>
      <circle r="41" stroke={dark} strokeWidth="5" />
      <circle r="41.5" stroke={gold} strokeWidth="3.4" />
      <circle r="39" stroke={color} strokeWidth="1.2" />
      <circle r="44" stroke={light} strokeDasharray="1 4" opacity=".78" />
      {[-1, 1].map((side) => (
        <g key={side} transform={"scale(" + side + " 1)"}>
          <path d={sides[design]} fill={sun ? gold : gem} stroke={metal} strokeWidth=".9" />
          <path d="M-43 0Q-41 37-6 42L-14 38Q-29 35-35 23" stroke={light} strokeWidth=".9" />
          <path d="M-5 40Q-30 35-36 20Q-30 39-6 46Z" fill={gold} />
          {(sun || design === "aurora") &&
            [0, 1, 2].map((i) => (
              <path
                key={i}
                d="M-38 21Q-51 8-50-8Q-44 8-36 9Z"
                transform={"rotate(" + -i * 14 + ")"}
                fill={gem}
                stroke={metal}
                strokeWidth=".6"
              />
            ))}
          {design === "eclipse" && <path d="M-41-12-34-21-34-15Z" fill="#fff3a2" />}
          {design === "royal" && <path d="M-43-11-47 0-43 9-39 0Z" fill={gem} stroke={light} />}
          <path d={spark} fill={light} transform="translate(-28 -32)" />
          {flower &&
            [-22, 9, 38].map((i) => (
              <g key={i} transform={"rotate(" + i + ") translate(-42 0)"}>
                {[0, 72, 144, 216, 288].map((a) => (
                  <ellipse
                    key={a}
                    cy="-3.5"
                    rx="2.6"
                    ry="4"
                    fill={gem}
                    stroke={light}
                    strokeWidth=".45"
                    transform={"rotate(" + a + ")"}
                  />
                ))}
                <circle r="2" fill="#ffef9b" />
              </g>
            ))}
        </g>
      ))}
      {design === "royal" && (
        <g stroke={light} strokeWidth=".75">
          <path d="M-17-48-8-43 0-54 8-43 17-48 13-38Q0-42-13-38Z" fill={gold} />
          <path d="M0-50 4-44 0-40-4-44Z" fill={gem} />
        </g>
      )}
      {moon && <path d="M6-52A10 10 0 1 0 12-39A9 9 0 0 1 6-52" fill={gold} stroke={light} />}
      {sun && (
        <g transform="translate(0 -41)" stroke={light}>
          {[0, 30, 60, 90, 120, 150].map((a) => (
            <path key={a} d="M0-12V12" transform={"rotate(" + a + ")"} />
          ))}
          <circle r="6" fill={gem} strokeWidth="2" />
        </g>
      )}
      <path d="M-16 39 0 43 16 39 0 53Z" fill={gold} stroke={metal} />
      <path d="M0 34 8 42 0 52-8 42Z" fill={gem} stroke={light} strokeWidth="1.2" />
      <path d="M0 35 0 48-6 42Z" fill={light} opacity=".55" />
      <g className="member-flare" fill="white">
        <path d={spark} transform="translate(3 40)" />
        <path d={spark} transform="translate(38 -20)" />
      </g>
      {!compact && (
        <g className="member-orbit">
          <circle r="47" fill="none" />
          <path d="M0-43A43 43 0 0 1 17-39" stroke={light} strokeWidth="1.5" />
          <path d={spark} fill="white" transform="translate(17 -39)" />
        </g>
      )}
    </svg>
  );
}

export function MemberName({
  identity,
  children,
  still = false,
}: {
  identity?: PremiumIdentity | null | undefined;
  children: ReactNode;
  still?: boolean;
}) {
  const { protectedMode, reducedMotion, hidden } = usePerformance();
  const nick = memberStyle(identity, "member_nick"),
    emblem = memberStyle(identity, "member_emblem");
  if (!nick && !emblem) return <>{children}</>;
  const crest = emblem && regalia[emblem],
    tone = nick && regalia[nick];
  return (
    <>
      {crest && <crest.Icon aria-hidden className="member-mark" style={{ color: crest.color }} />}
      {tone ? (
        <span
          className="member-ink"
          data-paused={still || protectedMode || reducedMotion || hidden}
          style={
            { "--ink-a": tone.color, "--ink-b": tone.light, "--ink-c": tone.metal } as CSSProperties
          }
        >
          {children}
        </span>
      ) : (
        children
      )}
    </>
  );
}
