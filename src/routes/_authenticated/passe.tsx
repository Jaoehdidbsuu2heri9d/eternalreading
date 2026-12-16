import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { BookOpen, Check, Clock3, Eye, Gift, Lock, Sparkles, Ticket } from "lucide-react";
import { z } from "zod";
import { SeasonCrest } from "@/components/SeasonCrest";
import { Button } from "@/components/common/EButton";
import { CosmeticPreview } from "@/components/cosmetics/CosmeticPreview";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useSession } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { RARITY_LABEL, RARITY_COLOR } from "@/lib/cosmetics";

export const Route = createFileRoute("/_authenticated/passe")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Passe de temporada — Eternal" }] }),
  component: PassPage,
});

const kinds = {
  banner: "Banner",
  background: "Fundo",
  border: "Borda",
  frame: "Moldura",
  effect: "Efeito",
};
const rewardSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: z.string(),
  rarity: z.string(),
  kind: z.enum(["banner", "background", "border", "frame", "effect"]),
  preview: z.string(),
  animation: z.string(),
  effect: z.object({
    style: z.string().default(""),
    intensity: z.number().default(1),
    speed: z.number().default(1),
    size: z.number().default(1),
  }),
  chapters: z.number().int().positive(),
  claimed: z.boolean(),
  equipped: z.boolean(),
});
type Reward = z.infer<typeof rewardSchema>;
const passSchema = z.object({
  season: z.number().int().positive(),
  title: z.string(),
  endsAt: z.string(),
  reads: z.number().int().nonnegative(),
  rewards: z
    .array(rewardSchema)
    .nullable()
    .transform((rewards) => rewards ?? []),
});
const db: SupabaseClient = supabase;
const endDate = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});
const chapters = (n: number) => (n === 1 ? "1 capítulo" : `${n} capítulos`);
type Action =
  { type: "claim"; season: number; item: Reward | null } | { type: "equip"; item: Reward };

async function getPass() {
  const { data, error } = await db.rpc("get_season_pass");
  if (error) {
    // The frontend may sync before the SQL editor installation.
    if (error.code === "PGRST202") return null;
    throw error;
  }
  return passSchema.nullable().parse(data);
}

function RewardArt({ item, large = false }: { item: Reward; large?: boolean }) {
  const avatar = item.kind === "border" || item.kind === "frame";
  return (
    <div
      className={
        large && avatar
          ? "relative scale-150"
          : "relative motion-safe:transition-transform motion-safe:group-hover:scale-105"
      }
    >
      <CosmeticPreview {...item} className={large ? "h-48" : "h-28 bg-transparent"} />
      {avatar && (
        <span
          aria-hidden
          className="absolute inset-0 m-auto grid size-12 place-items-center rounded-full bg-gradient-to-b from-[#2a2153] to-[#100b22] font-display text-2xl font-bold text-violet-100"
        >
          E
        </span>
      )}
    </div>
  );
}

function PassPage() {
  const { user } = useSession();
  const key = ["season-pass", user?.id];
  const query = useQuery({
    queryKey: key,
    enabled: !!user,
    queryFn: getPass,
    retry: 1,
    refetchInterval: 60_000,
  });
  const pass = query.data;
  if (!user || !pass?.rewards.length)
    return (
      <section className="mx-auto max-w-xl px-4 py-16 text-center">
        <Ticket aria-hidden className="mx-auto mb-4 h-10 w-10 text-violet-300" />
        <h1 className="text-2xl font-bold">Passe de temporada</h1>
        <p className="my-4 text-sm text-muted-foreground" role="status">
          {query.isPending
            ? "Carregando seu passe…"
            : query.isError
              ? "Não foi possível carregar o passe."
              : "Nenhuma temporada ativa no momento. Os itens resgatados continuam na sua coleção."}
        </p>
        {query.isError ? (
          <Button onClick={() => void query.refetch()}>Tentar novamente</Button>
        ) : (
          !query.isPending && (
            <Link className="text-violet-300 underline" to="/personalizar">
              Minha coleção
            </Link>
          )
        )}
      </section>
    );
  return <SeasonView key={user.id + ":" + pass.season} pass={pass} userId={user.id} />;
}

function SeasonView({ pass, userId }: { pass: z.infer<typeof passSchema>; userId: string }) {
  const cache = useQueryClient();
  const [selected, select] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const mutation = useMutation({
    mutationFn: async (action: Action) => {
      if (action.type === "equip") {
        const { error } = await supabase.rpc("equip_cosmetic", { p_cosmetic: action.item.id });
        if (error) throw error;
        return "Item equipado no seu perfil.";
      }
      const { data, error } = await db.rpc("claim_season_reward", {
        p_season: action.season,
        p_reward: action.item?.id ?? null,
      });
      if (error) throw error;
      if (!data) return "Nenhum prêmio novo disponível. Confira seu progresso.";
      return data === 1
        ? "Recompensa adicionada à sua coleção."
        : `${data} recompensas adicionadas à sua coleção.`;
    },
    onMutate: () => setNotice(""),
    onSuccess: (message) => setNotice(message),
    onError: () =>
      setNotice("Não foi possível confirmar a ação. Confira a coleção e tente novamente."),
    onSettled: async () => {
      await Promise.all(
        [
          ["season-pass", userId],
          ["cosmetics", userId],
          ["equipped", userId],
          ["shop"],
          ["shop-frames"],
          ["achievements", userId],
        ].map((queryKey) => cache.invalidateQueries({ queryKey })),
      );
    },
  });
  const { reads, rewards, season } = pass;
  const next = rewards.find((r) => r.chapters > reads);
  const level = next ? rewards.indexOf(next) : rewards.length;
  const available = rewards.filter((r) => r.chapters <= reads && !r.claimed).length;
  const claimed = rewards.filter((r) => r.claimed).length;
  const preview = rewards.find((r) => r.id === selected);
  const jade = season % 2 === 0;
  const pending = mutation.isPending;
  const claim = (item: Reward | null) => mutation.mutate({ type: "claim", season, item });
  const feedback = (
    <p
      role="status"
      className={mutation.isError ? "text-sm text-amber-200" : "text-sm text-emerald-200"}
    >
      {notice}
    </p>
  );
  return (
    <div className="mx-auto max-w-6xl px-3 py-5 sm:px-6 sm:py-8">
      <header
        className="relative isolate overflow-hidden rounded-3xl border border-white/10 bg-[#10112b] px-4 py-5 text-white sm:p-8"
        style={{
          background: jade
            ? "radial-gradient(ellipse at 83% 24%,#10796c,#0b3139 44%,#0c1326 83%)"
            : "radial-gradient(ellipse at 83% 24%,#3c50ba,#261d58 45%,#0e1129 83%)",
        }}
      >
        <div
          aria-hidden
          className="absolute inset-0 -z-10 opacity-40"
          style={{
            backgroundImage:
              "radial-gradient(#ffffff99 .8px,transparent 1px),radial-gradient(#ffffff66 1px,transparent 1.2px)",
            backgroundSize: "57px 61px,103px 95px",
            backgroundPosition: "2px 4px,30px 18px",
          }}
        />
        <div className="absolute -right-2 top-9 -z-10 w-[42%] max-w-[265px] sm:right-1 sm:top-0 sm:w-[38%] lg:right-14 lg:top-1">
          <SeasonCrest jade={jade} />
        </div>
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-200 sm:text-xs sm:tracking-[.15em]">
          <Ticket aria-hidden className="size-4" /> Passe de temporada
          <span className="rounded-md border border-emerald-200/30 bg-emerald-300/10 px-2 py-1 text-[10px] tracking-wide text-emerald-100">
            Grátis
          </span>
        </div>
        <div className="mt-4 w-[65%] sm:mt-6">
          <p className="text-xs font-medium text-white/75">
            Temporada {String(season).padStart(2, "0")}
          </p>
          <h1 className="mt-1 text-[clamp(1.8rem,5vw,3.5rem)] font-bold leading-[1.02] tracking-tight text-balance">
            {pass.title}
          </h1>
        </div>
        <p className="mt-4 flex items-center gap-1.5 text-xs text-white/85 sm:text-sm">
          <Clock3 className="size-4" aria-hidden />
          Até {endDate.format(new Date(pass.endsAt))} (Brasília)
        </p>
        <div className="mt-5 rounded-2xl border border-white/10 bg-[#080c20]/80 p-4 backdrop-blur-sm sm:mt-8 sm:flex sm:items-center sm:gap-8 sm:p-5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <p className="font-display text-xl font-bold">
                Nível {level}
                <span className="text-sm text-white/60"> / {rewards.length}</span>
              </p>
              <span className="text-xs font-semibold text-white/85">{chapters(reads)}</span>
            </div>
            <div
              className="mt-2 flex gap-1"
              role="progressbar"
              aria-label="Nível do passe"
              aria-valuenow={level}
              aria-valuemin={0}
              aria-valuemax={rewards.length}
            >
              {rewards.map((r, i) => {
                const previous = rewards[i - 1]?.chapters ?? 0;
                const fill = Math.min(1, Math.max(0, (reads - previous) / (r.chapters - previous)));
                return (
                  <span key={r.id} className="h-2 flex-1 overflow-hidden rounded-full bg-white/15">
                    <span
                      className="block h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-100"
                      style={{ width: fill * 100 + "%" }}
                    />
                  </span>
                );
              })}
            </div>
            <p className="mt-2 text-sm text-white/80">
              {next ? (
                <>
                  Leia mais {chapters(next.chapters - reads)} para liberar{" "}
                  <strong className="text-amber-200">{next.name}</strong>.
                </>
              ) : (
                "Você completou todos os níveis!"
              )}
            </p>
          </div>
          {available ? (
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() => claim(null)}
              className="mt-4 w-full bg-amber-200 font-bold text-[#201636] hover:bg-amber-100 sm:mt-0 sm:w-auto"
            >
              <Gift className="size-4" aria-hidden />
              {pending
                ? "Aguarde…"
                : available === 1
                  ? "Resgatar prêmio"
                  : `Resgatar todos (${available})`}
            </Button>
          ) : (
            <Link
              to={next ? "/favoritos" : "/personalizar"}
              className="mt-4 flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white/10 px-5 text-sm font-bold hover:bg-white/20 sm:mt-0"
            >
              <BookOpen className="size-4" aria-hidden />
              {next ? "Minha biblioteca" : "Minha coleção"}
            </Link>
          )}
        </div>
      </header>

      <section aria-labelledby="reward-list" className="mt-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="reward-list" className="text-xl font-bold sm:text-2xl">
            Recompensas exclusivas
          </h2>
          <span className="text-xs font-semibold text-violet-200">
            {claimed} de {rewards.length} resgatadas
          </span>
        </div>
        <p className="my-2 text-sm leading-relaxed text-muted-foreground">
          Só a primeira leitura de cada capítulo conta. Resgate até o fim da temporada e guarde os
          itens para sempre.
        </p>
        {!preview && feedback}
        <ol className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
          {rewards.map((r, i) => {
            const unlocked = reads >= r.chapters;
            const ready = unlocked && !r.claimed;
            const tone = RARITY_COLOR[r.rarity];
            return (
              <li
                key={r.id}
                className={`flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-card ${ready ? "border-amber-300/60" : next === r ? "border-violet-400/70" : "border-white/10"}`}
              >
                <button
                  type="button"
                  className="group relative flex flex-1 flex-col text-left focus-visible:outline-offset-[-3px]"
                  aria-label={`Ver ${r.name}, nível ${i + 1}, ${chapters(r.chapters)}`}
                  onClick={() => {
                    setNotice("");
                    select(r.id);
                  }}
                >
                  <span
                    className="flex w-full items-center justify-between px-3 py-2 text-xs font-bold"
                    style={{ backgroundColor: tone + "10" }}
                  >
                    <span>Nv. {String(i + 1).padStart(2, "0")}</span>
                    {r.claimed ? (
                      <Check className="size-4 text-emerald-300" aria-label="Resgatado" />
                    ) : ready ? (
                      <Gift className="size-4 text-amber-200" aria-label="Disponível" />
                    ) : (
                      <Lock className="size-3.5 text-white/60" aria-label="Bloqueado" />
                    )}
                  </span>
                  <div
                    className="relative w-full overflow-hidden"
                    style={{ background: `radial-gradient(ellipse,${tone}38,transparent 76%)` }}
                  >
                    <RewardArt item={r} />
                    <span className="absolute right-1.5 bottom-1.5 rounded-full bg-black/50 p-1.5 text-white/85">
                      <Eye aria-hidden className="size-3.5" />
                    </span>
                  </div>
                  <span className="block w-full p-3">
                    <span className="block text-[11px] font-medium text-muted-foreground">
                      {kinds[r.kind]} ·{" "}
                      <span style={{ color: `color-mix(in srgb,${tone} 70%,white)` }}>
                        {RARITY_LABEL[r.rarity]}
                      </span>
                    </span>
                    <span className="mt-1 block text-sm font-semibold leading-snug">{r.name}</span>
                  </span>
                </button>
                <div className="px-2.5 pb-2.5">
                  {ready ? (
                    <Button
                      disabled={pending}
                      onClick={() => claim(r)}
                      aria-label={`Resgatar ${r.name}`}
                      className="w-full px-2"
                    >
                      Resgatar
                    </Button>
                  ) : r.claimed ? (
                    <Button
                      variant="secondary"
                      disabled={pending}
                      className="w-full gap-1 px-1 text-sm text-emerald-200"
                      onClick={() => {
                        setNotice("");
                        select(r.id);
                      }}
                    >
                      <Check aria-hidden className="size-4" />
                      {r.equipped ? "Em uso" : "Na coleção"}
                    </Button>
                  ) : (
                    <div className="flex h-11 items-center justify-center rounded-xl bg-white/5 text-xs font-medium text-white/75">
                      {next === r ? `${reads} / ` : ""}
                      {chapters(r.chapters)}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>
      <Dialog
        open={!!preview}
        onOpenChange={(open) => {
          if (!open) select(null);
        }}
      >
        {preview && (
          <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-2xl px-5 pt-9">
            <DialogTitle>{preview.name}</DialogTitle>
            <DialogDescription>
              {kinds[preview.kind]} · {RARITY_LABEL[preview.rarity]} · {chapters(preview.chapters)}
            </DialogDescription>
            <div className="overflow-hidden rounded-xl bg-surface-2">
              <RewardArt item={preview} large />
            </div>
            {feedback}
            {preview.claimed ? (
              preview.equipped ? (
                <Link to="/personalizar" className="py-3 text-center font-bold text-emerald-200">
                  Em uso · Ver minha coleção
                </Link>
              ) : (
                <Button
                  disabled={pending}
                  onClick={() => mutation.mutate({ type: "equip", item: preview })}
                >
                  <Sparkles className="size-4" aria-hidden />
                  Equipar no perfil
                </Button>
              )
            ) : reads >= preview.chapters ? (
              <Button disabled={pending} onClick={() => claim(preview)}>
                Resgatar recompensa
              </Button>
            ) : (
              <p className="text-sm text-muted-foreground">
                Leia mais {chapters(preview.chapters - reads)} para liberar este item.
              </p>
            )}
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
