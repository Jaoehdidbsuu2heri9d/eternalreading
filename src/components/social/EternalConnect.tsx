import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Check, ChevronDown, Copy, Share2, Trophy } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { supabase } from "@/integrations/supabase/client";
import { refreshCosmetics } from "@/lib/cosmetic-collections";

type Summary = {
  code: string;
  enabled: boolean;
  invited: number;
  active: number;
  rewards: { goal: number; coins: number; name: string; claimed: boolean }[];
  leaders: { username: string; active_count: number }[];
};

async function requestConnect(milestone = 0): Promise<Summary> {
  const { data, error } = await (supabase as SupabaseClient).rpc("eternal_connect", { milestone });
  if (error || !data?.code)
    throw new Error(
      error?.message?.includes("Confirme seu e-mail")
        ? "Confirme seu e-mail para participar."
        : "Não foi possível atualizar o Eternal Connect.",
    );
  return data;
}

export function EternalConnect({ uid }: { uid: string }) {
  const [open, toggle] = useState(false);
  const [notice, say] = useState("");
  const [shared, notifyShare] = useState("");
  const client = useQueryClient();
  const key = ["eternal-connect", uid];
  const summary = useQuery({
    queryKey: key,
    queryFn: () => requestConnect(),
    enabled: open,
    retry: 1,
    staleTime: 30000,
  });
  const claim = useMutation({
    mutationFn: requestConnect,
    onMutate: () => say(""),
    onSuccess: async (data, goal) => {
      await client.cancelQueries({ queryKey: key });
      client.setQueryData(key, data);
      const item = data.rewards.find((i) => i.goal === goal);
      say(
        item
          ? item.name + " e " + item.coins + " Eternal Coins recebidos!"
          : "Recompensa recebida!",
      );
      for (const name of ["wallet", "coin-history"])
        void client.invalidateQueries({ queryKey: [name, uid] });
      await refreshCosmetics(client);
    },
    onError: () => {
      say("Não foi possível confirmar o resgate. Confira suas metas.");
      void summary.refetch();
    },
  });
  const data = summary.data;
  const next = data?.rewards.find((r) => r.goal > data.active);
  async function share(native: boolean) {
    if (!data?.enabled) return;
    const url = new URL("/convite", window.location.origin);
    url.searchParams.set("ref", data.code);
    try {
      if (native && navigator.share) {
        await navigator.share({
          title: "Eternal Reading",
          text: "Vem ler comigo na Eternal! Meu convite é " + data.code,
          url: url.href,
        });
        notifyShare("Convite compartilhado.");
      } else {
        await navigator.clipboard.writeText(url.href);
        notifyShare("Link copiado!");
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError"))
        notifyShare("Selecione o código acima para copiar manualmente.");
    }
  }
  return (
    <section className="overflow-hidden rounded-3xl border border-teal-200/20 bg-[#0c1021] text-white">
      <button
        className="flex min-h-24 w-full items-center justify-between gap-3 px-5 py-4 text-left sm:px-7"
        style={{
          background:
            "linear-gradient(90deg,#080e22 5%,#0a102abe 42%,#100e2840 80%),url(/collections/connect/bridge.svg) center 42%/cover",
        }}
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        <span>
          <strong className="block text-xl font-black tracking-tight">
            Eternal <span className="text-teal-200">Connect</span>
          </strong>
          <span className="mt-1 block max-w-[25ch] text-sm text-slate-100 sm:max-w-none">
            Convide leitores e desbloqueie a coleção Órbita Celeste.
          </span>
        </span>
        <ChevronDown
          aria-hidden
          className={"shrink-0 rounded-full bg-black/60 p-1 " + (open ? "rotate-180" : "")}
          size={32}
        />
      </button>
      {open && (
        <div className="space-y-4 p-4 sm:p-6">
          {!data &&
            (summary.isError ? (
              <div role="alert">
                {summary.error.message}{" "}
                <Button variant="outline" onClick={() => summary.refetch()}>
                  Tentar novamente
                </Button>
              </div>
            ) : (
              <p role="status">Preparando o convite…</p>
            ))}
          {data && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-widest text-teal-200">Seu código</p>
                  <code className="select-all text-lg font-bold tracking-wider">{data.code}</code>
                </div>
                {data.enabled ? (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      className="border-white/20 bg-transparent px-3 hover:bg-white/10"
                      onClick={() => share(false)}
                    >
                      <Copy size={16} />
                      Copiar link
                    </Button>
                    {typeof navigator.share === "function" && (
                      <Button className="px-3" onClick={() => share(true)}>
                        <Share2 size={16} />
                        Convidar
                      </Button>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-amber-200">
                    Convite desativado, expirado ou esgotado.
                  </p>
                )}
              </div>
              {shared && (
                <p role="status" className="text-sm text-teal-100">
                  {shared}
                </p>
              )}
              <p className="text-sm leading-relaxed text-slate-300">
                Seu amigo precisa criar uma conta com o convite, confirmar o e-mail e ler 5
                capítulos diferentes em pelo menos 3 dias. A indicação conta após 48 horas de conta.
                Releituras não somam pontos. O convite deve ser usado nas primeiras 48 horas do
                cadastro.
              </p>
              <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
                <div>
                  <p className="text-sm text-slate-300">
                    <strong className="text-lg text-teal-200">{data.active} ativos</strong> ·{" "}
                    {data.invited} convites usados
                  </p>
                  <progress
                    aria-label="Próxima meta"
                    className="my-2 h-2 w-full accent-teal-300"
                    value={Math.min(data.active, 10)}
                    max={next?.goal ?? 10}
                  />
                  <p className="mb-3 text-xs text-slate-300">
                    {next
                      ? "Próxima meta em " + next.goal + " indicações ativas"
                      : "Todas as metas alcançadas"}
                  </p>
                  {data.rewards.map((item) => (
                    <div
                      className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 py-3"
                      key={item.goal}
                    >
                      <span className="text-sm">
                        <b>{item.name}</b>
                        <span className="block text-xs text-amber-200">
                          +{item.coins} Eternal Coins
                        </span>
                      </span>
                      {item.claimed ? (
                        <span className="inline-flex items-center gap-1 text-xs text-teal-200">
                          <Check size={15} />
                          Recebido
                        </span>
                      ) : data.active < item.goal ? (
                        <span className="text-xs text-slate-300">
                          {data.active} / {item.goal}
                        </span>
                      ) : (
                        <Button
                          disabled={claim.isPending}
                          aria-label={"Resgatar " + item.name}
                          onClick={() => claim.mutate(item.goal)}
                        >
                          Resgatar
                        </Button>
                      )}
                    </div>
                  ))}
                  <p role="status" className="text-sm text-teal-100">
                    {notice}
                  </p>
                  <Link
                    className="inline-block py-3 text-sm font-semibold text-teal-200 underline"
                    to="/personalizar"
                  >
                    Ver meus cosméticos
                  </Link>
                </div>
                <div className="min-w-0">
                  <h3 className="mb-3 flex items-center gap-2 font-bold">
                    <Trophy className="text-amber-200" size={18} />
                    Top 20 embaixadores
                  </h3>
                  {!data.leaders.length && (
                    <p className="text-sm text-slate-300">A primeira posição ainda está aberta.</p>
                  )}
                  <ol className="max-h-80 overflow-auto">
                    {data.leaders.map((p, i) => (
                      <li
                        key={p.username}
                        className="flex items-center gap-3 border-t border-white/10 py-3 text-sm"
                      >
                        <span className="text-violet-300">{i + 1}</span>
                        <Link
                          className="min-w-0 flex-1 truncate hover:underline"
                          to="/perfil/$username"
                          params={{ username: p.username }}
                        >
                          @{p.username}
                        </Link>
                        <b className="text-teal-200">{p.active_count}</b>
                      </li>
                    ))}
                  </ol>
                  <Button
                    className="mt-2"
                    variant="ghost"
                    disabled={summary.isFetching || claim.isPending}
                    onClick={() => summary.refetch()}
                  >
                    Atualizar dados
                  </Button>
                  {summary.isError && <p role="alert">Os dados podem estar desatualizados.</p>}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
