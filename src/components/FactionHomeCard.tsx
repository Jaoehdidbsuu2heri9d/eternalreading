import { Link } from "@tanstack/react-router";
import { ArrowRight, Bird, Compass, Flame, Moon, Swords } from "lucide-react";
import { useFactionDirectory, useMyFaction } from "@/lib/faction-api";
import { FactionEmblem } from "@/components/FactionEmblem";

export function FactionHomeCard({ userId }: { userId: string | undefined }) {
  const membership = useMyFaction(userId);
  const directory = useFactionDirectory(!!userId && !!membership.data);
  const faction = directory.data?.find(item => item.slug === membership.data?.faction_slug);
  const isNew = membership.isSuccess && !membership.data;
  if (!userId) return null;
  return <section aria-label="Facções Eternal" className="mb-6 flex min-w-0 flex-wrap items-center gap-3 rounded-2xl border border-primary/25 bg-gradient-to-br from-card via-card to-primary/10 p-4 sm:p-5" style={faction ? { borderColor: faction.accent_color + "66" } : undefined}>
    {faction ? <FactionEmblem faction={faction} className="h-12 w-12 sm:h-14 sm:w-14" /> : <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-primary/20 bg-primary/10 text-primary"><Swords className="h-6 w-6" aria-hidden /></span>}
    <div className="min-w-0 flex-1 basis-40"><p className="text-[10px] font-bold uppercase tracking-wider text-primary">Facções Eternal</p><h2 className="mt-1 break-words text-base font-black sm:text-lg">{faction ? faction.name : isNew ? "Qual será o seu estandarte?" : "Conheça as quatro ordens"}</h2>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{membership.data ? membership.data.contribution_points.toLocaleString("pt-BR") + " pontos de contribuição · missões, guerra e prêmios" : "Entre gratuitamente em uma ordem. Suas leituras ajudam a equipe a conquistar novas vitórias."}</p>
      {isNew && <div className="mt-2 flex items-center gap-2" aria-label="As quatro ordens"><Flame className="h-4 w-4 text-red-300" /><Moon className="h-4 w-4 text-violet-300" /><Compass className="h-4 w-4 text-emerald-300" /><Bird className="h-4 w-4 text-blue-300" /></div>}
    </div>
    <Link to="/faccoes" className="gradient-eternal inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold text-primary-foreground sm:w-auto">{membership.data ? "Minha facção" : isNew ? "Escolher facção" : "Ver facções"} <ArrowRight className="h-4 w-4" /></Link>
  </section>;
}
