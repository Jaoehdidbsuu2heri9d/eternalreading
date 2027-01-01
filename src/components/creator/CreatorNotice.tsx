import { useRef, type ReactNode } from "react";
import { Eye, Feather, Flame, Gem, ScrollText, Sparkles, Swords, WandSparkles } from "lucide-react";
import { LogoMark } from "../Logo";
import { usePerformance } from "../PerformanceProvider";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../ui/dialog";
import { Seraph } from "./Seraph";
import { describe, graces, roman, skills, type Intervention } from "./powers";
import "./notice.css";

function announcement({ kind, amount }: Intervention) {
  switch (kind) {
    case "observe":
      return ["Presença divina", "Olhar do Criador", Eye, "sky"] as const;
    case "skill":
      return ["Habilidade EX", skills[amount]?.split(" · ")[0], WandSparkles, "violet"] as const;
    case "grace":
      return ["Bênção de combate", graces[amount]?.split(" · ")[0], Swords, "rose"] as const;
    case "xp":
      return ["Patrocínio do Criador", "+" + amount + " XP", Flame, "rose"] as const;
    case "coins":
      return ["Patrocínio do Criador", "+" + amount + " EC", Gem, "sky"] as const;
    case "contract":
      return ["Contrato divino", "Pacto de leitura", ScrollText, "violet"] as const;
    case "appoint":
      return ["Nomeação celestial", "Asa " + roman[amount - 1], Feather, "sky"] as const;
    case "remove":
      return ["Fim do ciclo", "Retorno ao firmamento", Feather, "violet"] as const;
    default:
      return ["Mensagem pessoal", "Voz do Criador", Sparkles, "sky"] as const;
  }
}

export function CreatorEmblem() {
  return (
    <div className="cr-emblem" aria-hidden="true">
      <div className="cr-starfield" />
      <div className="cr-brand">
        <LogoMark />
      </div>
      <Seraph portrait />
      <svg className="cr-flares" viewBox="0 0 300 173" fill="currentColor">
        {[0, 1].map((side) => (
          <g key={side} transform={side ? "translate(300) scale(-1 1)" : ""}>
            <path d="M49 25l1.5 8L56 35l-5.5 1.5L49 46l-1.5-9.5L42 35l5.5-2Z" />
            <path d="M74 117l2 11 8 2-8 2-2 11-2-11-8-2 8-2Z" />
            <path d="M110 10l1 5 4 1-4 1-1 5-1-5-4-1 4-1Z" />
          </g>
        ))}
      </svg>
    </div>
  );
}

export function CreatorNotice({
  letter,
  close,
  children,
  preview = false,
}: {
  letter: Intervention;
  close: () => void;
  children?: ReactNode;
  preview?: boolean;
}) {
  const start = useRef<HTMLSpanElement>(null);
  const { mode, reducedMotion, protectedMode } = usePerformance();
  const [label, title, Icon, color] = announcement(letter);
  const { kind, amount } = letter;
  const detail =
    kind === "skill"
      ? skills[amount]?.split(" · ")[1]
      : kind === "grace"
        ? graces[amount]?.split(" · ")[1] + " durante uma hora a partir do envio."
        : kind === "xp" || kind === "coins"
          ? "O Criador escolheu patrocinar sua jornada."
          : describe(letter);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent
        className="cr-notice"
        data-kind={kind}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          start.current?.focus({ preventScroll: true });
        }}
        data-tone={color}
        data-motion={reducedMotion ? "off" : protectedMode ? "light" : mode}
      >
        <span ref={start} tabIndex={-1} className="cr-transmission outline-none">
          [ {preview ? "Prévia do Criador" : "Notificação do Sistema"} ]
        </span>
        <CreatorEmblem />
        <div className="cr-notice-type">
          <Icon size={17} aria-hidden />
          {label}
        </div>
        <DialogTitle className="cr-heading">{title}</DialogTitle>
        <DialogDescription className="cr-detail">{detail}</DialogDescription>
        {letter.body && <blockquote>“{letter.body}”</blockquote>}
        {children}
        <button type="button" className={children ? "cr-later" : "cr-primary"} onClick={close}>
          {preview ? "Voltar à edição" : children ? "Fechar" : "Continuar"}
        </button>
      </DialogContent>
    </Dialog>
  );
}
