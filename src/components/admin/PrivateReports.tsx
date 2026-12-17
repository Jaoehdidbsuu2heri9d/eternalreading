import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/common/EButton";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

async function reports(id?: string) {
  const { data, error } = await supabase.rpc("peer_moderation", id ? { p_review: id } : {});
  if (error) throw error;
  return data as { id: string; username: string; body: string; reported_at: string }[];
}
export function PrivateReports() {
  const qc = useQueryClient();
  const queryKey = ["admin-peer-reports"];
  const queue = useQuery({ queryKey, queryFn: () => reports(), retry: false, gcTime: 0 });
  const review = useMutation({
    mutationFn: reports,
    onSuccess: (rows) => qc.setQueryData(queryKey, rows),
    onError: () => toast.error("Falha ao concluir denúncia."),
  });
  return (
    <section className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <h2 className="font-bold">Mensagens privadas denunciadas</h2>
      {queue.isError ? (
        <Button variant="outline" onClick={() => queue.refetch()}>
          Tentar carregar denúncias
        </Button>
      ) : queue.isPending ? (
        <p>Carregando…</p>
      ) : !queue.data.length ? (
        <p className="text-sm text-muted-foreground">Nenhuma denúncia pendente.</p>
      ) : (
        queue.data.map((row) => (
          <article key={row.id} className="space-y-2 border-t border-border pt-3 text-sm">
            <Link
              to="/perfil/$username"
              params={{ username: row.username }}
              className="font-semibold"
            >
              @{row.username}
            </Link>{" "}
            · {new Date(row.reported_at).toLocaleString("pt-BR")}
            <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{row.body}</p>
            <Button
              size="sm"
              variant="outline"
              disabled={review.isPending}
              onClick={() => review.mutate(row.id)}
            >
              Marcar como analisada
            </Button>
          </article>
        ))
      )}
    </section>
  );
}
