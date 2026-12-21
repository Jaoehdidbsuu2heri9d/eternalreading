import { useState } from "react";
import type { QueueChapter } from "@/lib/chapter-publisher";
import { field } from "./WorkForm";
export function ChapterTiming({
  now,
  chapter,
  disabled,
  onChange,
}: {
  now: number;
  chapter: QueueChapter;
  disabled: boolean;
  onChange: (scheduledAt: string) => void;
}) {
  const d = chapter.scheduledAt ? new Date(chapter.scheduledAt) : null;
  return (
    <div className="mt-2 space-y-1 text-xs">
      {chapter.checks?.length ? (
        <p className="text-amber-300">Confira antes de publicar · {chapter.checks.join(" · ")}</p>
      ) : null}
      <label className="block text-muted-foreground">
        Agendar (hora local) · vazio usa a data do envio
        <input
          aria-label={"Agendar capítulo " + chapter.number}
          className={field}
          type="datetime-local"
          disabled={disabled}
          value={
            d
              ? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
              : ""
          }
          onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : "")}
        />
      </label>
      {d && d.getTime() <= now && !disabled && (
        <p className="text-amber-300">Horário vencido. A publicação será imediata.</p>
      )}
    </div>
  );
}

export function BatchTiming({
  disabled,
  apply,
}: {
  disabled: boolean;
  apply: (start: number, interval: number) => void;
}) {
  const [date, setDate] = useState("");
  const [step, setStep] = useState("60");
  const [message, setMessage] = useState("");
  function plan() {
    const start = Date.parse(date),
      interval = Number(step);
    if (!Number.isFinite(start) || start <= Date.now() || start > 253402300799000)
      return setMessage("Escolha uma data futura.");
    if (!Number.isInteger(interval) || interval < 0 || interval > 43200 || !step)
      return setMessage("Use um intervalo de 0 a 43.200 minutos.");
    apply(start, interval);
    setMessage("Horários definidos. Confira e inicie o envio para agendar.");
  }
  return (
    <details className="my-3 rounded-xl border p-3 text-sm">
      <summary className="cursor-pointer">Programar capítulos em sequência</summary>
      <p className="my-2 text-xs text-muted-foreground">
        Substitui os horários dos capítulos pendentes na ordem da fila. Intervalo zero publica todos
        juntos. Rascunhos continuam privados.
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-0">
          Primeira publicação
          <input
            className={field}
            type="datetime-local"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <label className="min-w-0">
          Intervalo em minutos
          <input
            className={field}
            type="number"
            min={0}
            max={43200}
            value={step}
            onChange={(e) => setStep(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="min-h-11 rounded-xl bg-secondary px-3"
          disabled={disabled}
          onClick={plan}
        >
          Aplicar horários
        </button>
        <button
          type="button"
          disabled={disabled}
          className="min-h-11 px-3"
          onClick={() => {
            apply(0, 0);
            setMessage("Horários removidos.");
          }}
        >
          Limpar horários
        </button>
      </div>
      <p role="status">{message}</p>
    </details>
  );
}
