import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/common/EButton";

export function OfflineRights() {
  const [slug, setSlug] = useState("");
  const action = useMutation({
    mutationFn: async (allow: boolean | undefined) => {
      const { data, error } = await supabase.rpc("rupture_offline", {
        p_slug: slug.trim(),
        ...(allow === undefined ? {} : { p_allow: allow }),
      });
      if (error || typeof data !== "boolean") throw new Error();
      return data;
    },
  });
  return (
    <details className="rounded-xl border border-border p-4">
      <summary className="cursor-pointer font-bold">Permissões de leitura offline</summary>
      <p className="my-3 text-sm">
        Autorize somente quando houver permissão para distribuir uma cópia local. Revogar impede
        novos downloads. Os arquivos já baixados continuam no dispositivo.
      </p>
      <fieldset className="min-w-0 flex flex-wrap items-end gap-3" disabled={action.isPending}>
        <label className="min-w-0">
          Identificador da obra após /obra/
          <input
            className="block rounded-lg bg-background p-2 w-full border border-border"
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value);
              action.reset();
            }}
          />
        </label>
        <Button type="button" disabled={!slug.trim()} onClick={() => action.mutate(undefined)}>
          Consultar permissão
        </Button>
        {action.isSuccess && (
          <>
            <span role="status">{action.data ? "Autorizada" : "Bloqueada"}</span>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                if (
                  window.confirm(
                    (action.data ? "Revogar" : "Autorizar") + " downloads de " + slug + "?",
                  )
                )
                  action.mutate(!action.data);
              }}
            >
              {action.data ? "Revogar" : "Autorizar download"}
            </Button>
          </>
        )}
        {action.isError && (
          <p role="alert">
            Verifique o identificador da obra publicada e se o SQL 0097 foi instalado.
          </p>
        )}
      </fieldset>
    </details>
  );
}
