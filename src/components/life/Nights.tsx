import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useMotion } from "./Visuals";
import "./nights.css";
const scenes = [
  ["Padrão", "#08080b", "#08080b", ""],
  ["Chuva na janela", "#476384", "#121d38", "╱"],
  ["Biblioteca e lareira", "#a04e21", "#25131a", "✧"],
  ["Jardim de cerejeiras", "#9d5a88", "#321b49", "❀"],
  ["Observatório", "#383585", "#080722", "✧"],
  ["Palácio imperial", "#8c4329", "#291529", "◆"],
  ["Fundo do oceano", "#196977", "#041732", "○"],
  ["Cidade cyberpunk", "#854bcd", "#140c2c", "│"],
] as const;
function sound(index: number) {
  const ctx = new AudioContext(),
    buffer = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate),
    samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++)
    samples[i] = (Math.random() * 2 - 1) * (index === 2 && Math.random() < 0.0006 ? 9 : 1);
  const source = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    gain = ctx.createGain();
  source.loop = true;
  source.buffer = buffer;
  filter.type = index === 1 ? "highpass" : "lowpass";
  filter.frequency.value = [0, 1350, 520, 820, 190, 380, 360, 720][index]!;
  const swell = ctx.createOscillator(),
    depth = ctx.createGain();
  swell.frequency.value = index === 6 ? 0.13 : 0.24;
  depth.gain.value = filter.frequency.value * 0.42;
  swell.connect(depth).connect(filter.frequency);
  gain.gain.value = index === 1 ? 0.034 : 0.13;
  source.connect(filter).connect(gain).connect(ctx.destination);
  swell.start();
  source.start();
  void ctx.resume();
  return ctx;
}
export function Nights({ panel }: { panel: HTMLDivElement | null }) {
  const [scene, choose] = useState(() => {
    try {
      return Number(localStorage.getItem("eternal-night")) || 0;
    } catch {
      return 0;
    }
  });
  const [playing, set] = useState(false),
    [error, warn] = useState(false);
  const context = useRef<AudioContext | null>(null);
  const motion = useMotion(),
    item = scenes[scene] ?? scenes[0];
  useEffect(
    () => () => {
      void context.current?.close();
    },
    [],
  );
  useEffect(() => {
    const hide = () => {
      if (document.hidden) {
        void context.current?.suspend();
      } else void context.current?.resume();
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, []);
  function stop() {
    void context.current?.close();
    context.current = null;
    set(false);
  }
  return (
    <>
      {panel &&
        createPortal(
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <label>
              Eternal Nights{" "}
              <select
                className="max-w-full rounded-lg border bg-background p-2"
                value={scene}
                onChange={(e) => {
                  stop();
                  choose(Number(e.target.value));
                  try {
                    localStorage.setItem("eternal-night", e.target.value);
                  } catch {
                    /* optional */
                  }
                }}
              >
                {scenes.map(([name], i) => (
                  <option key={name} value={i}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            {scene > 0 && (
              <button
                className="min-h-11 rounded-xl border px-3"
                aria-pressed={playing}
                onClick={() => {
                  if (playing) stop();
                  else
                    try {
                      context.current = sound(scene);
                      set(true);
                      warn(false);
                    } catch {
                      warn(true);
                    }
                }}
              >
                {playing ? "Desligar som" : "Ouvir ambiente"}
              </button>
            )}
            {error && <span>Som indisponível.</span>}
          </div>,
          panel,
        )}
      {scene > 0 && (
        <div
          aria-hidden
          className={"night-land " + motion}
          style={{ background: "linear-gradient(" + item[2] + "," + item[1] + "," + item[2] + ")" }}
        >
          {[false, true].map((right) => (
            <svg
              key={String(right)}
              className={right ? "right-0 -scale-x-100" : "left-0"}
              viewBox="0 0 240 800"
              preserveAspectRatio="xMinYMid slice"
            >
              <circle
                cx="94"
                cy="220"
                r="62"
                fill={scene === 7 ? "#ff81df" : "#ffe5ab"}
                opacity=".32"
              />
              {scene === 1 && (
                <path stroke="#0b101d" strokeWidth="12" d="M112 0V800M0 308H240M0 610H240" />
              )}
              {scene === 2 && (
                <>
                  {[0, 1, 2, 3, 4].map((j) => (
                    <g transform={"translate(0 " + j * 96 + ")"} key={j}>
                      <rect y="80" width="240" height="14" fill="#231316" />
                      {Array.from({ length: 14 }, (_, i) => (
                        <rect
                          key={i}
                          x={i * 18}
                          y={10 + ((i * j) % 20)}
                          width="15"
                          height={70 - ((i * j) % 20)}
                          fill={["#613e2b", "#40262b", "#241f26"][i % 3]}
                        />
                      ))}
                    </g>
                  ))}
                  <path fill="#ffad48" d="M50 690Q20 640 78 565L80 610L112 525Q170 645 119 690Z" />
                </>
              )}
              {scene === 3 && (
                <path
                  d="M-10 780Q10 380 97 210L105 100M53 333L168 279 214 173M77 255L16 140"
                  stroke="#2d192c"
                  strokeWidth="14"
                  fill="none"
                />
              )}
              {scene === 4 && (
                <g transform="rotate(-24 104 220)" fill="none" stroke="#c6c2ff" opacity=".6">
                  <ellipse cx="104" cy="220" rx="120" ry="24" />
                  <ellipse cx="104" cy="220" rx="92" ry="16" />
                </g>
              )}
              {scene === 5 &&
                [0, 1, 2, 3].map((i) => (
                  <path
                    key={i}
                    transform={"translate(90 " + (410 + 85 * i) + ") scale(" + (1 + i * 0.24) + ")"}
                    fill="#200f1d"
                    d="M-75 0Q-50 7 0 -39Q50 7 75 0L40 12V62H-40V12Z"
                  />
                ))}
              {scene === 6 &&
                [0, 1, 2, 3, 4, 5].map((i) => (
                  <path
                    key={i}
                    transform={"translate(" + i * 36 + " 0)"}
                    d="M0 810Q40 685 8 600Q-20 740 0 810"
                    fill="#042432"
                  />
                ))}
              {scene === 7 &&
                Array.from({ length: 8 }, (_, i) => (
                  <g
                    key={i}
                    transform={"translate(" + i * 32 + " " + (350 + ((i * 47) % 146)) + ")"}
                  >
                    <rect width="30" height="460" fill="#13102a" />
                    <path
                      stroke={i % 2 ? "cyan" : "#fb76b9"}
                      strokeWidth="4"
                      strokeDasharray="5 12"
                      d="M6 10V300M18 30V220"
                    />
                  </g>
                ))}
              {Array.from({ length: 24 }, (_, i) => (
                <text
                  key={i}
                  x={(i * 67) % 228}
                  y={(i * 113) % 800}
                  style={{ animationDelay: -i * 0.53 + "s" }}
                  fill="#fff1d8"
                  opacity=".52"
                >
                  {item[3]}
                </text>
              ))}
            </svg>
          ))}
        </div>
      )}
    </>
  );
}
