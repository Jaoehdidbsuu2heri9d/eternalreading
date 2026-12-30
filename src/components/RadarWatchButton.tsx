import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, BellOff } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { radarKey, saveRadarWatch, useRadarWatch } from "@/lib/radar-api";
import { radarMigrationMissing } from "@/lib/radar";

export function RadarWatchButton({ userId, mangaId, favorite, favoriteLoading, title }: {
  userId: string; mangaId: string; favorite: boolean; favoriteLoading: boolean; title?: string;
}) {
  const qc = useQueryClient();
  const watch = useRadarWatch(userId, mangaId);
  const enabled = watch.data ?? favorite;
  const save = useMutation({
    mutationFn: (next: boolean) => saveRadarWatch(userId, mangaId, next),
    onSuccess: async (_, next) => {
      const key = ["radar-watch", userId];
      await qc.cancelQueries({ queryKey: key });
      qc.setQueryData<Record<string, boolean>>(key, old => ({ ...old, [mangaId]: next }));
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["radar-sync", userId] }),
        qc.invalidateQueries({ queryKey: radarKey(userId) }),
        qc.invalidateQueries({ queryKey: ["notifications", userId] }),
      ]);
    },
  });
  if (watch.isError && radarMigrationMissing(watch.error)) return null;
  return <div className="flex min-w-0 flex-col gap-1">
    <Button type="button" variant="outline" className={enabled ? "min-h-11 border-primary/30 bg-primary/5 text-primary" : "min-h-11"}
      aria-label={title ? "Avisos de capítulos de " + title : undefined} aria-pressed={enabled} disabled={watch.isPending || watch.isError || favoriteLoading || save.isPending}
      onClick={() => save.mutate(!enabled)}>
      {enabled ? <Bell className="h-4 w-4" aria-hidden /> : <BellOff className="h-4 w-4" aria-hidden />}
      {watch.isPending ? "Consultando avisos…" : watch.isError ? "Avisos indisponíveis" : save.isPending ? "Salvando…" : enabled ? "Avisos ativos" : "Avisar lançamentos"}
    </Button>
    {watch.isError && <Button type="button" variant="ghost" onClick={()=>void watch.refetch()}>Tentar novamente</Button>}
    {(watch.isError || save.isError) && <p role="alert" className="text-xs text-destructive">Não foi possível atualizar avisos.</p>}
  </div>;
}
