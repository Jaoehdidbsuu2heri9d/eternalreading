import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { usePremiumHub } from "@/hooks/usePremiumHub";
import { savePremiumPreferences, savePremiumPreset, applyPremiumPreset, deletePremiumPreset } from "@/lib/premium.functions";
import { PremiumPersonalizationView, type PreferenceInput } from "./PremiumPersonalizationView";

export function PremiumPersonalization() {
  const query = usePremiumHub();
  const qc = useQueryClient();
  const savePreferences = useServerFn(savePremiumPreferences);
  const savePreset = useServerFn(savePremiumPreset);
  const applyPreset = useServerFn(applyPremiumPreset);
  const deletePreset = useServerFn(deletePremiumPreset);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const refresh = async (text: string) => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["premium-hub"] }),
      qc.invalidateQueries({ queryKey: ["premium-appearance"] }),
      qc.invalidateQueries({ queryKey: ["cosmetics"] }),
      qc.invalidateQueries({ queryKey: ["equipped"] }),
      qc.invalidateQueries({ queryKey: ["profile"] }),
    ]);
    setMessage({ text, error: false });
  };
  const onError = (error: unknown) => setMessage({ error: true, text: error instanceof Error ? error.message : "Não foi possível salvar. Tente novamente." });
  const onMutate = () => setMessage(null);
  const preferences = useMutation({ mutationFn: (data: PreferenceInput) => savePreferences({ data }), onMutate, onError, onSuccess: () => refresh("Seu estilo foi atualizado.") });
  const create = useMutation({ mutationFn: (name: string) => savePreset({ data: { name } }), onMutate, onError, onSuccess: () => refresh("Combinação salva. Ela já pode ser aplicada ao seu perfil.") });
  const apply = useMutation({ mutationFn: (presetId: string) => applyPreset({ data: { presetId } }), onMutate, onError, onSuccess: () => refresh("Combinação aplicada ao seu perfil.") });
  const remove = useMutation({ mutationFn: (presetId: string) => deletePreset({ data: { presetId } }), onMutate, onError, onSuccess: () => refresh("Combinação removida. Seus cosméticos continuam no inventário.") });
  const busy = preferences.isPending || create.isPending || apply.isPending || remove.isPending;

  if (query.isPending) return <p aria-busy="true" className="py-8 text-sm text-muted-foreground">Carregando seu estilo…</p>;
  if (query.isError || !query.data) return <div role="alert" className="rounded-2xl border border-border p-6"><p className="text-sm">Não foi possível carregar suas personalizações.</p><Button className="mt-4" variant="secondary" onClick={() => void query.refetch()}><RefreshCw className="h-4 w-4" aria-hidden /> Tentar novamente</Button></div>;
  return <>
    {message ? <p role={message.error ? "alert" : "status"} className={`mb-5 rounded-xl border p-3 text-sm ${message.error ? "border-destructive/30 text-destructive" : "border-success/30 text-success"}`}>{message.text}</p> : null}
    <PremiumPersonalizationView hub={query.data} busy={busy} onSavePreferences={(data) => preferences.mutate(data)} onSavePreset={(name) => create.mutate(name)} onApplyPreset={(id) => apply.mutate(id)} onDeletePreset={(id) => remove.mutate(id)} />
  </>;
}
