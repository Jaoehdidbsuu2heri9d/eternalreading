import { useId } from "react";
import { pets } from "./data";
import "./seal.css";

// Mirrored silhouettes keep the faces legible even on the small profile crest.
const masks = [
  "M0 10 24 31 11 52 0 59Z",
  "M0 18 11 16 26 3 22 29 29 39 17 40 0 60Z",
  "M0 5 9 23 28 9 24 26 15 34 30 28 20 43 8 45 0 62Z",
  "M0 8 15 15 26 6 21 25 24 39 11 53 0 59Z",
  "M0 14 6 19 26 0 20 25 30 18 26 32 15 39 25 42 11 49 0 60Z",
  "M0 2 7 21 24 11 21 30 31 32 17 42 13 55 0 62Z",
];
export function Familiar({ pet, level = 1 }: { pet: number; level?: number }) {
  const gid = "f" + useId().replace(/:/g, "");
  return (
    <svg
      role="img"
      aria-label={pets[pet] + " · nível " + level}
      viewBox="-36 -3 72 72"
      width="64"
      height="64"
      className="dv-pet"
    >
      <defs>
        <linearGradient id={gid} x2="0.8" y2="1">
          <stop stopColor="#fffcdf" />
          <stop offset=".46" stopColor="currentColor" />
          <stop offset="1" stopColor="#40315d" />
        </linearGradient>
      </defs>
      {[-1, 1].map((x) => (
        <g key={x} transform={"scale(" + x + " 1)"}>
          <path d={masks[pet]} stroke="currentColor" fill={"url(#" + gid + ")"} />
          <path fill="#0d0a24" d="M0 22 6 28 23 19 14 35 10 46 0 55Z" />
          <path fill="currentColor" d="M0 28 5 39 0 51Z" />
          <path fill="white" d="M5 34 16 28 11 35 6 37Z" />
          {level >= 3 && <path stroke="#fff1b4" fill="none" d="M24 12 31 4 33 27 26 33" />}
        </g>
      ))}
      <path d="M0 11 4 18 0 25-4 18Z" fill="#fff8d1" />
      {level === 5 && (
        <ellipse cx="0" cy="6" rx="18" ry="4" stroke="#ffe9a3" fill="none" strokeWidth="2" />
      )}
    </svg>
  );
}
export function CelestialSeal({
  stage,
  pet,
  level,
}: {
  stage: number;
  pet: number;
  level: number;
}) {
  const uid = "s" + useId().replace(/:/g, "");
  return (
    <div className="dv-seal" aria-hidden>
      <svg viewBox="-120 -120 240 240" fill="none" stroke="currentColor">
        <defs>
          <radialGradient id={uid} cx=".66" cy=".22" r=".8">
            <stop stopColor="#211936" />
            <stop offset=".78" stopColor="#0b0918" />
            <stop offset=".97" stopColor="currentColor" />
            <stop offset="1" stopColor="#fff" />
          </radialGradient>
        </defs>
        <g className="dv-orbit">
          <circle r="99" strokeDasharray="1 4" strokeWidth="5" />
          <circle r="92" />
          <circle r="71" opacity=".65" />
          {[0, 60, 120, 180, 240, 300].map((a, i) => (
            <g key={a} transform={"rotate(" + a + ")"}>
              <path d="M0-92 79.67 46H-79.67Z" opacity=".18" />
              <path d="M0-111 5-92 0-82-5-92Z" fill={i <= stage ? "currentColor" : "#161027"} />
              <path d="M0-80V-60" opacity=".6" />
            </g>
          ))}
        </g>
        <circle r="58" fill={"url(#" + uid + ")"} />
        {!pet && <path fill="currentColor" d="M0-42 6-7 28 0 6 7 0 42-6 7-28 0-6-7Z" />}
      </svg>
      {pet > 0 && <Familiar pet={pet} level={level} />}
    </div>
  );
}
