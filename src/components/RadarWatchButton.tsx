import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, BellOff } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { radarKey, saveRadarWatch, useRadarWatch } from "@/lib/radar-api";
import { radarMigrationMissing } from "@/lib/radar";

export function RadarWatchButton({ userId, mangaId, favorite, favoriteLoading }: {
  userId: string; mangaId: string; favorite: boolean; favoriteLoading: boolean;
}) {
  const qc = useQueryClient();
  const watch = useRadarWatch(userId, mangaId);
  const enabled = watch.data ?? favorite;
  const save = useMutation({
    mutationFn: () => saveRadarWatch(userId, mangaId, !enabled),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["radar-watch", userId, mangaId] }),
        qc.invalidateQueries({ queryKey: radarKey(userId) }),
        qc.invalidateQueries({ queryKey: ["notifications", userId] }),
      ]);
    },
  });
  if (watch.isError && radarMigrationMissing(watch.error)) return null;
  return <div className="flex min-w-0 flex-col gap-1">
    <Button type="button" variant="outline" className={enabled ? "min-h-11 border-primary/30 bg-primary/5 text-primary" : "min-h-11"}
      aria-pressed={enabled} disabled={watch.isPending || watch.isError || favoriteLoading || save.isPending}
      onClick={() => save.mutate()}>
      {enabled ? <Bell className="h-4 w-4" aria-hidden /> : <BellOff className="h-4 w-4" aria-hidden />}
      {enabled ? "Avisos ativos" : "Avisar lançamentos"}
    </Button>
    {(watch.isError || save.isError) && <p role="alert" className="text-xs text-destructive">Não foi possível atualizar avisos.</p>}
  </div>;
}
