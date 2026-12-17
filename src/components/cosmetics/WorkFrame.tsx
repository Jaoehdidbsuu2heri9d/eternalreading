import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { useProfile } from "@/hooks/useAuth";
import { Button } from "@/components/common/EButton";
import { UserAvatar, type FrameLike } from "@/components/UserAvatar";
import { refreshCosmetics } from "@/lib/cosmetic-collections";
import { atelierDb } from "@/lib/atelier";

export function WorkFrame({ user, work }: { user: User; work: string }) {
  const qc = useQueryClient();
  const { data: profile } = useProfile(user);
  const key = ["work-frame", user.id, work];
  async function fetchFrame(claim: boolean) {
    const { data, error } = await atelierDb.rpc("manhwa_frame", { p_manga: work, p_claim: claim });
    if (!claim && (error?.code === "PGRST202" || (!error && (!data || Array.isArray(data)))))
      return null;
    if (error || !data || (claim && !data.owned))
      throw new Error(
        "Não foi possível verificar sua moldura. Atualize a página e tente novamente.",
      );
    return data as FrameLike & { ready: boolean; owned: boolean };
  }
  const status = useQuery({ queryKey: key, queryFn: () => fetchFrame(false), retry: false });
  const take = useMutation({
    mutationFn: () => fetchFrame(true),
    retry: false,
    onSuccess: async (data) => {
      qc.setQueryData(key, data);
      await refreshCosmetics(qc);
    },
  });
  if (status.isError)
    return (
      <Button variant="ghost" onClick={() => void status.refetch()}>
        Tentar carregar moldura
      </Button>
    );
  const frame = status.data;
  if (!frame) return null;
  return (
    <section
      aria-label="Moldura da obra"
      className="mt-4 flex min-w-0 flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-violet-300/15 bg-gradient-to-r from-violet-400/10 to-transparent px-5 py-4"
    >
      <UserAvatar
        size={60}
        username={profile?.username ?? "Eternal"}
        avatarPath={profile?.avatar_path}
        avatarUrl={profile?.avatar_url}
        showFrame={false}
        previewFrame={frame}
      />
      <div className="min-w-0 flex-1 basis-36">
        <h2 className="text-sm font-semibold">Moldura exclusiva da obra</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {frame.owned
            ? "No seu inventário"
            : frame.ready
              ? "Primeiro capítulo concluído. Resgate gratuito."
              : "Conclua um capítulo desta obra para desbloquear."}
        </p>
      </div>
      {frame.owned ? (
        <Link
          to="/personalizar"
          hash={"moldura-" + frame.slug}
          className="inline-flex min-h-11 items-center text-sm font-semibold text-violet-200 hover:underline"
        >
          Ver no inventário
        </Link>
      ) : (
        frame.ready && (
          <Button disabled={take.isPending} variant="secondary" onClick={() => take.mutate()}>
            {take.isPending ? "Resgatando…" : "Resgatar moldura"}
          </Button>
        )
      )}
      {take.error && (
        <p role="alert" className="text-xs text-rose-200">
          {take.error.message}
        </p>
      )}
    </section>
  );
}
