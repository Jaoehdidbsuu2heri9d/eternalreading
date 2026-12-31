import { snapshot, recoverRead } from "@/lib/optimized-reads";
import { lazy, Suspense, useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { toggleFavorite, signMediaUrls } from "@/lib/api";
import { loadLayout, type Layout, type Overview } from "@/lib/home-v3";
import { libraryKey } from "@/lib/library-api";
const HomeEvents = lazy(() => import("./HomeEvents"));
const db = supabase as SupabaseClient;
export function useHomeTools(uid: string | undefined) {
  const client = useQueryClient(),
    key = ["home-overview", uid];
  const storage = "eternal:home:v3:" + uid;
  const [prefs, set] = useState(() => ({ storage, value: loadLayout(storage) }));
  const layout = prefs.storage === storage ? prefs.value : loadLayout(storage);
  const [message, alert] = useState("");
  const change = (value: Layout) => {
    set({ storage, value });
    try {
      localStorage.setItem(storage, JSON.stringify(value));
    } catch {
      alert("Sem acesso ao armazenamento. Ajustes válidos apenas nesta tela.");
    }
  };
  const overviewQuery = useQuery({
    queryKey: key,
    enabled: !!uid,
    staleTime: 120000,
    ...recoverRead,
    queryFn: ({ signal }) => snapshot(async request => {
      const { data, error } = await db.rpc("home_overview").abortSignal(request);
      if (error) throw error;
      const result = data as Overview;
      const illustrated = Object.values(result.works).filter((w) => w.art);
      if (illustrated.length) {
        const urls = await signMediaUrls(illustrated.map((w) => w.art)).catch(() => []);
        illustrated.forEach((w, i) => {
          w.art = urls[i] ?? null;
        });
      }
      return result;
    }, signal),
  });
  const overview = overviewQuery.data;
  const share = useMutation({
    mutationFn: async () => {
      const { error } = await db.rpc("home_share", { enabled: !overview?.sharing });
      if (error) throw error;
    },
    onSuccess: async () => {
      alert("");
      await client.invalidateQueries({ queryKey: key });
    },
    onError: () => alert("Não foi possível atualizar o compartilhamento."),
  });
  const favorite = useMutation({
    mutationFn: ({ id, on }: { id: string; on: boolean }) => toggleFavorite(uid!, id, on),
    onSuccess: async () => {
      alert("");
      await Promise.all(
        [libraryKey(uid), ["fav", uid], ["favorites", uid], ["radar", uid]].map((queryKey) =>
          client.invalidateQueries({ queryKey }),
        ),
      );
    },
    onError: () => alert("Não foi possível atualizar os favoritos. Tente novamente."),
  });
  return {
    overview,
    overviewQuery,
    layout,
    change,
    message,
    share: () => share.mutate(),
    sharingBusy: share.isPending,
    favorite,
    events: uid ? (
      <Suspense fallback={null}>
        <HomeEvents uid={uid} crates={overview?.crates} />
      </Suspense>
    ) : null,
  };
}
