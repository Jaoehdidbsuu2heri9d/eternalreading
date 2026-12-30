import { useId } from "react";
import "./rupture.css";

export const invaders = [
  "Vorath, o Devorador de Mundos",
  "Selyra, a Serpente Coral",
  "Kael, o Rei da Fornalha",
  "Aster, a Lua Partida",
  "Morgrin, o Colosso de Gelo",
  "Véspera, a Bruxa do Tempo",
  "Raijin, o Trovão Carmesim",
  "Nerion, o Leviatã",
  "Ithara, a Aranha de Vidro",
  "Ossian, o Guardião das Tumbas",
  "Zair, o Grifo Solar",
  "Eris, a Rainha dos Espelhos",
];
export const grades = ["", "Invasão", "Calamidade", "Extinção", "Catástrofe"];
export const supreme = "Nêmesis, o Devorador Divino";
export const devourer = "O Devorador de Eras";
export const isFinalBoss = (name?: string) => name === devourer || name === supreme;
export const phaseOf = (hp: number, max: number, name?: string) =>
  isFinalBoss(name)
    ? Math.max(1, Math.min(5, 6 - Math.ceil((5 * hp) / Math.max(1, max))))
    : hp <= max / 4
      ? 3
      : hp <= max / 2
        ? 2
        : 1;
// Half silhouettes are mirrored around the central axis. Each evolves at 50% and 25%.
const sigils = [
  [
    "#f59aff",
    "M78 83 39 55 12 5 57 29 46 6 97 41 120 5 138 47 119 69 147 99 136 143 98 170 73 116 33 91 58 90Z",
  ],
  ["#ff837d", "M53 114Q-8 16 128 24L160 44 96 67 44 48Q38 91 77 85L134 61 117 127 89 159Z"],
  ["#ffac48", "M102 60 65 11 72 46 16 23 37 81 9 70 85 132 92 170 144 129 126 40Z"],
  ["#b7b1ff", "M32 17Q-25 134 140 158L102 115 149 80 122 30Q20 113 32 17Z"],
  ["#80edff", "M97 5 109 52 146 23 123 103 92 158 62 103 21 115 5 45 51 71 40 12 82 53Z"],
  ["#e99fff", "M9 98 80 14 104 31 135 5 116 61 154 88 118 131 116 157 66 125 71 97Z"],
  ["#ff6269", "M31 7 141 50 111 68 152 86 71 167 90 114 7 86 78 56Z"],
  ["#63dacf", "M1 22Q103 66 115 15L137 63 86 126Q58 174 9 128L59 120 26 97 85 83Z"],
  [
    "#fd9fc6",
    "M9 89 24 11 93 55 138 21 107 82 44 47 10 146 31 60 92 124 118 165 151 90 94 42 41 28Z",
  ],
  ["#b6ef9e", "M44 94Q0 14 103 26L147 65 100 103 134 114 127 151 110 127 101 164 81 127 47 131Z"],
  ["#ffe48c", "M3 9 87 56 122 10 135 50 154 86 95 154 89 126 30 132 67 108 8 72 43 77Z"],
  ["#adedff", "M9 86 66 16 115 80 132 19 151 77 114 143 68 115 36 145 49 88Z"],
] as const;
export function invaderColor(name: string) {
  if (name === supreme) return "#ff526c";
  return name === devourer ? "#ffb84f" : sigils[invaders.indexOf(name)]?.[0];
}
export function Boss({ name, phase }: { name: string; phase: number }) {
  const id = useId(),
    index = invaders.findIndex((n) => n.split(",")[0] === name.split(",")[0]);
  const [tint, path] =
    isFinalBoss(name)
      ? [
          name === supreme
            ? ["#ff526c", "#ec8aff", "#af8cff", "#ee235e", "#ffdf93"][phase - 1]!
            : ["#ffc16b", "#e16545", "#dc4ca0", "#9666ff", "#fff0bb"][phase - 1]!,
          "M169 118 113 166 104 137 64 159 69 114 11 71 46 76 18 11 115 53 111 9 160 50Z",
        ]
      : (sigils[index] ?? sigils[0]!);
  return (
    <svg
      key={phase}
      aria-hidden="true"
      viewBox="0 0 360 180"
      className="rupture-mask"
      style={{ color: phase === 3 && !isFinalBoss(name) ? "#ff674e" : tint }}
    >
      <defs>
        <linearGradient id={id} x1="0" x2="0.5" y2="1">
          <stop stopColor="currentColor" />
          <stop offset=".45" stopColor="#1c152e" />
          <stop offset="1" stopColor="currentColor" />
        </linearGradient>
      </defs>
      <circle cx="180" cy="90" r="80" stroke="currentColor" strokeDasharray="1 6" fill="none" />
      <circle cx="180" cy="90" r="63" fill="#0b0815" stroke="currentColor" strokeWidth="2" />
      {[0, 1].map((n) => (
        <g key={n} transform={n ? "translate(360 0) scale(-1 1)" : ""}>
          <path d={path} fill={"url(#" + id + ")"} stroke="currentColor" strokeWidth="1.7" />
          <path
            d="M180 165 153 136 120 124 92 54 160 73 180 44"
            fill="#120b21"
            stroke="currentColor"
          />
          <path
            d="M103 70Q147 76 170 108Q123 112 103 70"
            fill="currentColor"
            className="rupture-iris"
          />
          <path d="M133 82 142 90 140 105 134 97Z" fill="#0c0615" />
          <circle cx="142" cy="90" r="3" fill="#fff" />
          <path d="M108 100 156 116 173 148 150 125Z" fill="currentColor" />
          {phase >= 2 && (
            <path
              d="M174 85 136 29 156 43 180 3 180 57Z M79 119 40 168 98 129Z"
              fill="currentColor"
            />
          )}
          {isFinalBoss(name) && (
            <g stroke="currentColor" strokeWidth="2" fill="#130c24">
              <path d="M159 63Q102 49 68 9Q68 63 127 92Z" />
              <path d="M149 135 164 146 169 129 176 153 180 126" fill="currentColor" />
              {name === supreme && (
                <path d="M9 76 82 83 33 67 118 87 73 113 33 129 69 98Z" fill="currentColor" />
              )}
              {phase >= 4 && (
                <path d="M60 103 5 51 32 118 8 111 81 169 65 127 109 152Z" fill="currentColor" />
              )}
              {phase === 5 && (
                <g>
                  <path d="M179 57 151 25 173 29 180 1" fill="currentColor" />
                  <path d="M34 48Q88 57 108 105Q49 94 34 48Z" fill="#c02349" />
                  <circle cx="75" cy="77" r="10" />
                </g>
              )}
            </g>
          )}
          {phase >= 3 && (
            <path
              d="M180 108 169 113 180 142M129 139 89 170 136 152M13 26 82 70 35 60Z"
              fill="#fff2c8"
            />
          )}
        </g>
      ))}
      <path d="M180 43 190 64 180 82 170 64Z" fill="currentColor" stroke="white" />
      {name === supreme && (
        <g>
          <path d="M147 53Q180 7 213 53Q180 93 147 53" fill="currentColor" />
          <circle cx="180" cy="53" r="17" fill="#12071a" stroke="white" />
          <path d="M180 37 186 53 180 69 174 53Z" fill="currentColor" />
        </g>
      )}
    </svg>
  );
}
