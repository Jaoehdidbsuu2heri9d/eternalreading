import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { LockKeyhole } from "lucide-react";
import { getPremiumReadingStats } from "@/lib/premium-reading.functions";
import { currentReadingMonth } from "@/lib/premium/reading-stats";
import { PremiumReadingStatsView } from "./PremiumReadingStatsView";
export { PremiumReadingStatsView } from "./PremiumReadingStatsView";

export function PremiumReadingStats({ userId, enabled = true }: { userId?: string | undefined; enabled?: boolean }) {
  const [month, setMonth] = useState(currentReadingMonth);
  const load = useServerFn(getPremiumReadingStats);
  const report = useQuery({
    queryKey: ["premium-reading", userId, month], enabled: !!userId && enabled,
    queryFn: () => load({ data: { month } }), staleTime: 60_000, retry: 1,
  });
  if (!enabled) return <section className="rounded-2xl border border-border bg-card p-6 sm:p-8">
    <LockKeyhole className="mb-3 h-6 w-6 text-violet-300" aria-hidden />
    <h2 className="font-display text-xl font-bold">Sua retrospectiva de leitura</h2>
    <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">Acompanhe seu mês, os mundos que você mais visitou e seus gêneros favoritos com Eternal ou Sunshine. Seu histórico e as estatísticas do perfil continuam disponíveis para todos.</p>
    <Link to="/historico" className="mt-4 inline-flex min-h-11 items-center font-semibold text-violet-200 underline-offset-4 hover:underline">Abrir meu histórico</Link>
  </section>;
  return <PremiumReadingStatsView report={report.data} month={month} onMonth={setMonth}
    loading={report.isPending} error={report.isError} retry={() => void report.refetch()} />;
}
