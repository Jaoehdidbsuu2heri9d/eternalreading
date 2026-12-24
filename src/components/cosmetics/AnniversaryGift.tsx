import { useMutation, useQueryClient } from "@tanstack/react-query";
import { giftKey, useAnniversary } from "@/hooks/useAnniversary";
import { Gift } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { claimAnniversary, equipPieces, refreshCosmetics } from "@/lib/cosmetic-collections";
import type { loadAtelierCatalog } from "@/lib/atelier";
import { usePerformance } from "@/components/PerformanceProvider";
import { SupremeAtmosphere, SupremeFrame } from "./SupremeArt";

export function AnniversaryGift({
  userId,
  catalog,
  personalBanner,
}: {
  userId: string;
  catalog: Awaited<ReturnType<typeof loadAtelierCatalog>>;
  personalBanner: boolean;
}) {
  const available = useAnniversary(userId);
  const client = useQueryClient();
  const { ready, mode, reducedMotion, frameMotion } = usePerformance();
  const pieces = catalog.all.filter((c) => c.collection_slug === "supreme-jubileu");
  const owned = pieces.every((c) => catalog.owned.has(c.id));
  const equipped = pieces.every((c) => catalog.equipped.has(c.id));
  const action = useMutation({
    mutationFn: async (equip: boolean) => {
      if (equip) await equipPieces(userId, pieces);
      else await claimAnniversary();
    },
    onSuccess: async () => {
      await client.cancelQueries({ queryKey: giftKey(userId) });
      client.setQueryData(giftKey(userId), false);
      await refreshCosmetics(client);
    },
  });
  if (pieces.length !== 8 || (!owned && !available)) return null;
  const active = ready && !reducedMotion && mode !== "light" && frameMotion !== "off";
  return (
    <section className="jubilee-gift" aria-labelledby="jubilee-heading">
      <div className="jubilee-stage">
        <SupremeAtmosphere house="jubileu" compact active={active} />
        <span>
          <SupremeFrame house="jubileu" active={active} color="#b6eaff" />
        </span>
      </div>
      <div className="jubilee-copy">
        <p className="flex items-center gap-2 text-sm text-[#f9db9d]">
          <Gift size={17} />
          Presente de aniversário
        </p>
        <h2 id="jubilee-heading">3 anos de Clube Eterno</h2>
        <p>
          Obrigado por fazer parte da nossa história. A moldura, a borda, o banner, o título e a
          chuva de constelações agora vêm com insígnia, fundo e tema. As oito peças são permanentes.
        </p>
        {!owned && (
          <p className="mt-2 text-sm text-amber-100">Resgate até 07/01/2027 às 23h59 (Brasília).</p>
        )}
        {owned && !equipped && (
          <p className="mt-2 text-sm">
            As oito peças estão no seu inventário. Equipar o conjunto troca essas peças do visual
            atual{personalBanner ? " e desativa seu banner pessoal" : ""}.
          </p>
        )}
        <Button
          className="mt-4"
          disabled={action.isPending || equipped}
          onClick={() => action.mutate(owned)}
        >
          {action.isPending
            ? "Aguarde…"
            : equipped
              ? "Conjunto equipado"
              : owned
                ? "Equipar conjunto"
                : "Resgatar grátis"}
        </Button>
        {action.isError && (
          <p role="alert">
            Não foi possível {owned ? "equipar" : "resgatar"} o conjunto. Atualize a página e tente
            novamente.
          </p>
        )}
      </div>
    </section>
  );
}
