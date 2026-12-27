import { useState, type CSSProperties } from "react";
import {
  Hexagon,
  Orbit,
  Crown,
  Feather,
  Sun,
  Stars,
  Zap,
  Flame,
  CloudLightning,
  Eye,
  Axe,
  Castle,
  Check,
  Lock,
  Diamond,
} from "lucide-react";
import { branches, levels, type Hub } from "@/lib/rpg";
import { RpgBadge } from "./RpgCrest";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import "./rpg-skills.css";

const tracks = [
  {
    label: "Brasão",
    tone: "#7ee6ff",
    icons: [Hexagon, Orbit, Crown],
    note: "Muda a forma e a luz do seu brasão público.",
  },
  {
    label: "Inscrição",
    tone: "#d7acff",
    icons: [Feather, Sun, Stars],
    note: "Personaliza as letras e os detalhes do brasão.",
  },
  {
    label: "Chefe mundial",
    tone: "#ff9980",
    icons: [Zap, Flame, CloudLightning],
    note: "Os três golpes se somam. Leituras já validadas nesta semana também contam.",
  },
  {
    label: "Cerco de guildas",
    tone: "#ffd078",
    icons: [Eye, Axe, Castle],
    note: "O bônus vale para a próxima investida. O dano é arredondado para baixo e limitado a 300.",
  },
];
export function RpgSkills({
  hub: h,
  pending,
  learn,
}: {
  hub: Hub;
  pending: boolean;
  learn: (code: string) => Promise<boolean>;
}) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [failed, setFailed] = useState(false);
  const paths = h.bossBonus === undefined ? branches.slice(0, 2) : branches;
  const path = paths.findIndex((row) => row.some(([key]) => key === chosen));
  const node = paths[path]?.find(([key]) => key === chosen);
  const next = h.total < 30 ? 5 - (h.total % 5) : 0;
  const complete = h.skills.length === paths.length * 3;
  const locked = !h.role || h.points < 1;
  const preview = !!node && path < 2 && !!h.role;
  return (
    <section id="rpg-skills" className="rpg-panel skill-map">
      <div className="rpg-row">
        <h2>Árvore de habilidades</h2>
        <b>
          <Diamond size={15} />
          {h.points} {h.points === 1 ? "ponto livre" : "pontos livres"}
        </b>
      </div>
      <p>
        {!h.role
          ? "Escolha uma classe para começar."
          : complete
            ? "Todas as trilhas estão completas."
            : "Cada desbloqueio custa 1 ponto e permanece ao trocar de classe."}
      </p>
      {!complete && (
        <div className="skill-income">
          {next > 0
            ? "Próximo ponto em " + next + (next === 1 ? " capítulo" : " capítulos")
            : "Pontos de leitura completos · 30/30"}
          <button
            type="button"
            onClick={() =>
              document.getElementById("rpg-missions")?.scrollIntoView({ block: "center" })
            }
          >
            Ganhar pontos nas missões ↓
          </button>
        </div>
      )}
      <div className="skill-lanes">
        {paths.map((row, i) => {
          const track = tracks[i]!;
          const count = row.filter(([key]) => h.skills.includes(key)).length;
          return (
            <section
              key={track.label}
              style={{ "--path": track.tone } as CSSProperties}
              className="skill-lane"
            >
              <div className="skill-title">
                {track.label}
                <span>{count}/3</span>
              </div>
              <div className="skill-nodes">
                {row.map(([key, label, desc], j) => {
                  const acquired = h.skills.includes(key);
                  const before = j ? row[j - 1] : undefined;
                  const missing = before && !h.skills.includes(before[0]);
                  const Icon = track.icons[j]!;
                  const blocked = locked || !!missing;
                  const reason = acquired
                    ? "Aprendida"
                    : missing
                      ? "Exige " + before[1]
                      : !h.role
                        ? "Sem classe"
                        : !h.points
                          ? "Sem pontos"
                          : "1 ponto";
                  return (
                    <button
                      key={key}
                      type="button"
                      data-state={acquired ? "learned" : blocked ? "locked" : "ready"}
                      disabled={acquired || blocked}
                      onClick={() => {
                        setChosen(key);
                        setFailed(false);
                      }}
                    >
                      <span className="skill-icon">
                        <Icon size={22} />
                      </span>
                      <strong>{label}</strong>
                      <span className="skill-cost">
                        {acquired ? (
                          <Check size={12} />
                        ) : blocked ? (
                          <Lock size={11} />
                        ) : (
                          <Diamond size={11} />
                        )}
                        {reason}
                      </span>
                      <span className="skill-desc">{desc}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      <div role="status" className="mt-2 text-sm text-emerald-200">
        {feedback}
      </div>
      {node && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !pending) setChosen(null);
          }}
        >
          <DialogContent className="w-[92vw] max-w-sm rounded-xl border-cyan-300/40 bg-[#071428] text-white">
            <DialogTitle>{node[1]}</DialogTitle>
            <DialogDescription className="text-slate-200">
              {node[2]}. {tracks[path]?.note}
            </DialogDescription>
            {preview && h.role && (
              <div className="flex flex-wrap items-center justify-center gap-3 py-3">
                <RpgBadge
                  hero={{
                    role: h.role,
                    stage: levels.filter((n) => n <= h.total).length,
                    skills: [...h.skills, node[0]],
                    honor: h.honor,
                  }}
                />
              </div>
            )}
            <p className="text-sm">Saldo após aprender · {Math.max(0, h.points - 1)} pontos</p>
            {failed && (
              <p role="alert">Não foi possível aprender. Confira o saldo e tente novamente.</p>
            )}
            <button
              type="button"
              disabled={pending || locked || h.skills.includes(node[0])}
              className="min-h-12 rounded-lg bg-cyan-200 font-bold text-slate-950 disabled:opacity-50"
              onClick={async () => {
                if (await learn(node[0])) {
                  setFeedback(node[1] + " aprendida!");
                  setChosen(null);
                } else setFailed(true);
              }}
            >
              {pending ? "Salvando…" : "Aprender por 1 ponto"}
            </button>
            <button
              type="button"
              className="min-h-10"
              disabled={pending}
              onClick={() => setChosen(null)}
            >
              Cancelar
            </button>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}
