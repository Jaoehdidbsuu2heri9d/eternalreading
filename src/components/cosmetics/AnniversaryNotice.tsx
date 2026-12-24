import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/common/EButton";
import { claimAnniversary, refreshCosmetics } from "@/lib/cosmetic-collections";
import { giftKey, useAnniversary } from "@/hooks/useAnniversary";

export function AnniversaryNotice({ userId }: { userId: string }) {
  const client = useQueryClient();
  const available = useAnniversary(userId);
  const [dismissed, dismiss] = useState(false);
  const [received, confirm] = useState(false);
  const action = useMutation({
    mutationFn: claimAnniversary,
    onSuccess: async () => {
      confirm(true);
      await client.cancelQueries({ queryKey: giftKey(userId) });
      client.setQueryData(giftKey(userId), false);
      await refreshCosmetics(client);
    },
    onError: () => void client.invalidateQueries({ queryKey: giftKey(userId) }),
  });
  if (dismissed || (!available && !received)) return null;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) dismiss(true);
      }}
    >
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-md gap-0 overflow-y-auto rounded-3xl border-indigo-300/30 bg-[#0c0d26] p-0 text-center text-white">
        <div
          aria-hidden
          className="relative grid h-44 place-items-center overflow-hidden bg-[url('/collections/supreme/jubileu-banner.svg')] bg-cover bg-center"
        >
          <img
            src="/collections/supreme/jubileu-frame.svg"
            alt=""
            className="absolute size-52 motion-safe:animate-[pulse_3s_ease-in-out_infinite]"
          />
          <img
            src="/favicon.png"
            alt=""
            className="absolute top-[27%] h-[14%] rounded-full mix-blend-screen"
          />
        </div>
        <div className="px-5 pb-6 pt-4">
          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-sky-200">
            Clube Eterno · 3 anos
          </p>
          <DialogTitle className="font-serif text-2xl text-amber-100">
            {received ? "As 8 peças são suas!" : "Um presente para você"}
          </DialogTitle>
          <DialogDescription className="mt-3 text-sm leading-relaxed text-indigo-100">
            {received
              ? "O conjunto foi salvo no seu inventário. Seu visual atual continua como você deixou."
              : "Ganhe moldura animada, borda, banner, título, efeito, insígnia, fundo e tema. As oito peças ficam com você para sempre."}
          </DialogDescription>
          {received ? (
            <Link
              to="/personalizar"
              onClick={() => dismiss(true)}
              className="mt-5 block rounded-xl bg-indigo-200 p-3 font-bold text-indigo-950"
            >
              Ver e equipar em Personalizar
            </Link>
          ) : (
            <>
              <p className="mt-3 text-sm text-amber-100">
                Até 7 de janeiro de 2027, às 23h59 (Brasília)
              </p>
              <Button
                className="mt-5 w-full"
                disabled={action.isPending}
                onClick={() => action.mutate()}
              >
                {action.isPending ? "Resgatando…" : "Resgatar 8 peças grátis"}
              </Button>
              {action.isError && <p role="alert">Não foi possível confirmar. Tente novamente.</p>}
              <Button variant="ghost" className="mt-1 w-full" onClick={() => dismiss(true)}>
                Mais tarde
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
