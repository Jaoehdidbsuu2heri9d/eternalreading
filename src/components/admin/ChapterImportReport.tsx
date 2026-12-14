import type { ImportReport } from "@/lib/chapter-import";

export function ChapterImportReport({
  report,
  empty = false,
}: {
  report: ImportReport;
  empty?: boolean;
}) {
  const { skipped, metadata, issues } = report;
  if (!empty && !skipped.length && !metadata && !issues.length) return null;
  return (
    <div className="space-y-1 break-words text-sm text-muted-foreground">
      {empty && <p role="status">Nenhum capítulo novo pronto para envio nesta pasta.</p>}
      {skipped.length > 0 && (
        <details>
          <summary className="cursor-pointer">
            {skipped.length} {skipped.length === 1 ? "capítulo pulado" : "capítulos pulados"} · ver
            motivos
          </summary>
          <ul className="mt-1 max-h-32 overflow-y-auto text-xs">
            {skipped.map((label, index) => (
              <li key={index}>{label}</li>
            ))}
          </ul>
        </details>
      )}
      {metadata > 0 && (
        <p className="text-xs">
          {metadata}{" "}
          {metadata === 1 ? "arquivo auxiliar ignorado" : "arquivos auxiliares ignorados"}.
        </p>
      )}
      {issues.length > 0 && (
        <details
          open
          className="rounded-lg border border-amber-400/30 bg-amber-400/5 p-3 text-amber-300"
        >
          <summary className="cursor-pointer">
            {issues.length} {issues.length === 1 ? "capítulo" : "capítulos"} fora do lote. Corrija
            os arquivos e adicione a pasta de novo.
          </summary>
          <ul className="mt-2 max-h-32 space-y-1 overflow-y-auto text-xs">
            {issues.map((issue, index) => (
              <li key={index}>{issue}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
