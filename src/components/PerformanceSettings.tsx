import { Gauge } from "lucide-react";
import { usePerformance } from "@/components/PerformanceProvider";
import { Select } from "@/components/common/EInput";
import { frameMotionHint, parseFrameMotion, type PerformancePreference } from "@/lib/performance";

const options: { value: PerformancePreference; label: string; detail: string }[] = [
  { value: "auto", label: "Automático", detail: "Ajusta os efeitos conforme o aparelho e a economia de dados." },
  { value: "balanced", label: "Equilibrado", detail: "Menos efeitos simultâneos e carregamento econômico no leitor." },
  { value: "light", label: "Leve", detail: "Reduz animações e vídeos decorativos, sem alterar a resolução das páginas." },
  { value: "full", label: "Completo", detail: "Mantém os efeitos visuais completos." },
];
const labels = { full: "Completo", balanced: "Equilibrado", light: "Leve" };

export function PerformanceSettings() {
  const { ready, mode, preference, setPreference } = usePerformance();
  return <section className="mt-5 space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
    <div><h2 className="flex items-center gap-2 text-lg font-bold"><Gauge className="h-5 w-5 text-primary" aria-hidden /> Desempenho e animações</h2>
      <p className="mt-1 text-sm text-muted-foreground">Escolha o equilíbrio entre efeitos visuais e desempenho neste dispositivo. Seus cosméticos e benefícios continuam equipados.</p>
    </div>
    <div role="group" aria-label="Modo de desempenho" className="grid gap-2 sm:grid-cols-2">
      {options.map((option) => <button type="button" key={option.value} disabled={!ready} aria-pressed={preference === option.value} onClick={() => setPreference(option.value)}
        className={`min-h-16 min-w-0 rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${preference === option.value ? "border-primary bg-primary/10" : "border-border bg-background/30 hover:bg-secondary"}`}>
        <strong className="block text-sm">{option.label}</strong><span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{option.detail}</span>
      </button>)}
    </div>
    <FrameMotionSetting />
    <p role="status" className="text-xs text-muted-foreground">Modo ativo: {ready ? labels[mode] : "Detectando..."} · Preferência salva neste aparelho.</p>
  </section>;
}

function FrameMotionSetting() {
  const performance = usePerformance();
  const { ready, frameMotion, setFrameMotion } = performance;
  return (
    <div className="space-y-2 border-t border-border pt-3">
      <label className="text-sm font-semibold" htmlFor="frame-motion">
        Movimento das molduras
      </label>
      <Select
        id="frame-motion"
        aria-describedby="frame-motion-hint"
        value={frameMotion}
        disabled={!ready}
        onChange={(event) => setFrameMotion(parseFrameMotion(event.target.value))}
      >
        <option value="all">Todas as molduras</option>
        <option value="original">Só as animadas</option>
        <option value="off">Sem movimento</option>
      </Select>
      <p id="frame-motion-hint" className="text-xs leading-relaxed text-muted-foreground">
        {frameMotionHint(performance)}
      </p>
    </div>
  );
}
