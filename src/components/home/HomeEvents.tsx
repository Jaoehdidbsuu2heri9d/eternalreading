import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEventChest } from "@/hooks/useEventChest";
import { useGlobalEventTheme } from "@/hooks/useGlobalEventTheme";
import { classes, rpg, type Hub } from "@/lib/rpg";
import { supabase } from "@/integrations/supabase/client";
function Remaining({ end }: { end: string }) {
  const [now, set] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => set(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const min = Math.ceil((Date.parse(end) - now) / 60000);
  return (
    <span>
      {min > 0
        ? ` · ${Math.floor(min / 1440)}d ${Math.floor(min / 60) % 24}h ${min % 60}min`
        : " · Encerrado"}
    </span>
  );
}
type Pass = {
  title: string;
  endsAt: string;
  reads: number;
  rewards: { chapters: number; claimed: boolean }[] | null;
};
export default function HomeEvents({ uid, crates }: { uid: string; crates: number | undefined }) {
  const { data: h } = useQuery({
    queryKey: ["rpg", uid],
    queryFn: () => rpg<Hub>("rpg_hub", {}),
    staleTime: 30000,
    retry: false,
  });
  const { data: pass } = useQuery({
    queryKey: ["home-pass", uid],
    queryFn: () => rpg<Pass | null>("get_season_pass", {}),
    staleTime: 30000,
    retry: false,
  });
  const { data: theme } = useGlobalEventTheme();
  const chest = useEventChest(uid);
  const { data: limited } = useQuery({
    queryKey: ["home-limited"],
    staleTime: 60000,
    queryFn: async () => {
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from("cosmetics")
        .select("name,ends_at,collection_slug")
        .eq("active", true)
        .eq("in_shop", true)
        .not("collection_slug", "is", null)
        .or("starts_at.is.null,starts_at.lte." + now)
        .gt("ends_at", now)
        .order("ends_at")
        .limit(1);
      if (error) throw error;
      return data[0] ?? null;
    },
  });
  const ready = pass?.rewards?.filter((r) => !r.claimed && r.chapters <= pass.reads).length ?? 0;
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-xl font-bold">RPG e eventos</h2>
      <div className="v3-events">
        <Link to="/rpg">
          <strong>{h?.role ? classes[h.role].name : "Eternal RPG"}</strong>
          {h ? (
            <>
              <span>
                {h.daily
                  ? "Recompensa diária resgatada"
                  : h.today >= 3
                    ? "Resgate a recompensa diária"
                    : `Missão diária · ${h.today}/3 capítulos`}
              </span>
              <span>Chefe mundial · {Math.max(0, 500 - h.world)} / 500 PV</span>
              <progress aria-label="Vida do chefe" value={Math.max(0, 500 - h.world)} max={500} />
              {h.guild && (
                <span>
                  Guilda · Ataque {h.attack} · Defesa {h.defense}
                </span>
              )}
            </>
          ) : (
            <span>Ver missões e recompensas</span>
          )}
        </Link>
        <Link to="/loja" search={{ aba: "baus" }}>
          <strong>Baús e drops</strong>
          <span>{crates === undefined ? "Abrir inventário" : crates + " disponíveis"}</span>
          {theme && (
            <span>
              {theme.name}
              {theme.ends_at && <Remaining end={theme.ends_at} />}
            </span>
          )}
          {chest && <span>{chest.chapters} capítulos no evento</span>}
        </Link>
        <Link to="/passe">
          <strong>Passe de temporada</strong>
          {pass ? (
            <>
              <span>
                {pass.title}
                <Remaining end={pass.endsAt} />
              </span>
              <span>{ready} resgates disponíveis</span>
            </>
          ) : (
            <span>Ver temporada</span>
          )}
        </Link>
        {limited?.collection_slug ? (
          <Link to="/loja/colecoes/$slug" params={{ slug: limited.collection_slug }}>
            <strong>Por tempo limitado</strong>
            <span>
              {limited.name}
              {limited.ends_at && <Remaining end={limited.ends_at} />}
            </span>
          </Link>
        ) : (
          <Link to="/loja" search={{ aba: "colecoes" }}>
            <strong>Coleções</strong>
            <span>Ver novidades da loja</span>
          </Link>
        )}
      </div>
    </section>
  );
}
