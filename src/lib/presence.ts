import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { usePerformance } from "@/components/PerformanceProvider";
import type { EquippedItem } from "@/lib/media";
export const labels = {
  name: "Nome energizado",
  sky: "Céu e partículas",
  guardian: "Guardião animado",
  pet: "Dragão companheiro",
  cursor: "Cursor de cristal",
  touch: "Faíscas de toque",
  orbit: "Insígnia orbital",
  signature: "Assinatura",
  theme: "Interface e bio",
  card: "Cartão de leitor",
  aura: "Aura interativa",
  entry: "Entrada do perfil",
  couple: "Laço de casal",
  music: "Música opcional",
  crown: "Coroa flutuante",
};
export const tones = { violet: "#c38aff", ice: "#6ce8ff", ember: "#ff995f", rose: "#ff89bc" };
export const songs = { stars: "Constelações", rain: "Chuva de vidro", umbra: "Réquiem do Abismo" };
export type Choice = {
  palette: keyof typeof tones;
  styles: string[];
  melody: keyof typeof songs;
  favorite: string | null;
  spotlight: string | null;
};
export const defaults: Choice = {
  palette: "violet",
  styles: [],
  melody: "stars",
  favorite: null,
  spotlight: null,
};
export const db = supabase as SupabaseClient;
export type Pieces = Record<string, EquippedItem> | undefined;
export const standard = Object.keys(labels).filter((k) => !["couple", "cursor"].includes(k));
export function usePresence(id: string | undefined, monarch: boolean) {
  const query = useQuery({
    queryKey: ["presence", id],
    enabled: !!id,
    retry: false,
    queryFn: async () => {
      const { data, error } = await db
        .from("profile_presence")
        .select("styles,palette,melody,favorite,spotlight")
        .eq("user_id", id)
        .maybeSingle();
      if (error) throw error;
      return data && Array.isArray(data.styles) ? (data as Choice) : null;
    },
  });
  const [preview, setPreview] = useState<{ id: string; choice: Choice } | null>(null);
  if (preview && preview.id !== id) setPreview(null);
  const saved = query.data ?? defaults;
  const base = preview && preview.id === id ? preview.choice : saved;
  const choice =
    monarch && !base.styles.includes("quiet")
      ? {
          ...base,
          styles: [...new Set([...standard, ...base.styles])],
          palette: "violet" as const,
          melody: "umbra" as const,
        }
      : base;
  const enabled = (key: string) => choice.styles.includes(key);
  const couple = useQuery({
    queryKey: ["peer-couple", id],
    enabled: !!id && enabled("couple"),
    retry: false,
    queryFn: async () => {
      const { data, error } = await db.rpc("peer_couple", { p_user: id });
      if (error) throw error;
      return data as { username: string } | null;
    },
  });
  const partner = enabled("couple") ? couple.data?.username : undefined;
  const { ready, mode, frameMotion, reducedMotion, hidden } = usePerformance();
  const moving = ready && !hidden && mode !== "light" && !reducedMotion && frameMotion !== "off";
  const light = useRef<HTMLSpanElement>(null);
  const burst = useRef<HTMLSpanElement>(null);
  function interact(e: PointerEvent<HTMLDivElement>) {
    if (!moving) return;
    if (enabled("aura")) {
      light.current?.style.setProperty("--px", e.clientX + "px");
      light.current?.style.setProperty("--py", e.clientY + "px");
    }
    if (enabled("touch") && e.type === "pointerdown" && burst.current) {
      const el = burst.current;
      el.style.left = e.clientX + "px";
      el.style.top = e.clientY + "px";
      for (const [i, star] of Array.from(el.children).entries()) {
        const a = (i * Math.PI) / 4;
        star.animate(
          [
            { transform: "scale(.25)", opacity: 1 },
            {
              transform:
                "translate(" + Math.cos(a) * 60 + "px," + Math.sin(a) * 60 + "px) rotate(150deg)",
              opacity: 0,
            },
          ],
          { duration: 650, easing: "ease-out" },
        );
      }
    }
  }
  return {
    id,
    choice,
    enabled,
    monarch,
    partner,
    bindBurst: (el: HTMLSpanElement | null) => {
      burst.current = el;
    },
    bindLight: (el: HTMLSpanElement | null) => {
      light.current = el;
    },
    available: query.isSuccess,
    moving,
    preview: (value: Choice | null) => setPreview(value && id ? { id, choice: value } : null),
    props: {
      "data-presence": choice.styles.join(" "),
      "data-motion-on": moving,
      onPointerMove: moving && enabled("aura") ? interact : undefined,
      onPointerDown: moving && (enabled("aura") || enabled("touch")) ? interact : undefined,
    },
    vars: { "--pr": tones[choice.palette] } as CSSProperties,
  };
}
export type Scene = ReturnType<typeof usePresence>;
