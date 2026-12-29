import type { CSSProperties } from "react";
import { X } from "lucide-react";
import { omens, type Omen } from "@/lib/reading-drops";
import { usePerformance } from "./PerformanceProvider";

export function SystemOmen({ code, close }: { code: Omen; close: () => void }) {
  const { reducedMotion, protectedMode, hidden } = usePerformance();
  const [title, story] = omens[code];
  const breach = code === "intrusion" || code === "interference";
  const solar = code === "eclipse" || code === "vow";
  return (
    <aside
      role="status"
      aria-label="Aviso do Sistema"
      className="es-omen"
      data-motion={!reducedMotion && !protectedMode && !hidden}
      style={{ "--es": breach ? "#ff8a99" : solar ? "#ffcf74" : "#7fffe0" } as CSSProperties}
    >
      <svg viewBox="0 0 80 80" fill="none" stroke="currentColor" aria-hidden="true">
        <circle cx="40" cy="40" r="32" strokeDasharray="1 4" strokeWidth="4" />
        <path d="M12 40 40 7 68 40 40 73Z" opacity=".42" />
        <g strokeWidth="2">
          {breach ? (
            <path fill="#451b33" d="M45 9 19 44 37 43 31 70 61 32 43 35Z" />
          ) : solar ? (
            <>
              <circle cx="40" cy="40" r="19" fill="#22152c" />
              <path d="M50 24A19 19 0 0 0 35 58A19 19 0 0 1 50 24" fill="currentColor" />
            </>
          ) : (
            <>
              <path d="M5 40 Q40 6 75 40 Q40 74 5 40Z" fill="#052739" />
              <circle cx="40" cy="40" r="14" />
              <path d="M40 28 44 40 40 52 36 40Z" fill="currentColor" />
            </>
          )}
        </g>
      </svg>
      <div>
        <div className="es-label">Eternal RPG · Sinais do Vazio</div>
        <h3 className="mt-1 font-bold leading-tight text-white">{title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-200">{story}</p>
      </div>
      <button
        type="button"
        aria-label="Fechar aviso"
        onClick={close}
        className="absolute right-0 top-0 grid size-10 place-items-center"
      >
        <X size={17} />
      </button>
    </aside>
  );
}
