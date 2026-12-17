import { useState } from "react";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { Input } from "@/components/common/EInput";
import { KIND_LABEL, type CosmeticRow } from "@/lib/cosmetics";
import { cosmeticPalette } from "@/lib/cosmetic-art";
import { styleFor, type Tuning } from "@/lib/frame-style";
import { editPreset, type Atelier, useSetStatus } from "@/lib/atelier";
import { FrameDetails } from "./AtelierShelf";

export function SetHint({ pieces }: { pieces: CosmeticRow[] }) {
  const set = useSetStatus(pieces);
  if (!set) return null;
  return (
    <div
      role="status"
      className="mt-2 rounded-xl border border-violet-300/15 bg-violet-300/5 p-3 text-xs leading-relaxed text-violet-100"
    >
      <strong>
        {set.name} · {set.count}/{set.kinds.length}
      </strong>
      <p>
        {set.missing.length
          ? "Para ativar o efeito, equipe uma peça de cada categoria restante. " +
            set.missing.map((kind) => KIND_LABEL[kind]).join(" · ")
          : "Conjunto completo! Efeito exclusivo ativo na prévia."}
      </p>
    </div>
  );
}
export function FrameControls({
  item,
  atelier,
  onChange,
  busy,
}: {
  item: CosmeticRow;
  atelier: Atelier;
  onChange: (t: Tuning | null) => void;
  busy: boolean;
}) {
  const t = styleFor(item.frame_tuning);
  return (
    <fieldset
      disabled={busy}
      className="my-2 min-w-0 space-y-3 rounded-2xl border border-white/10 p-3"
    >
      <legend className="px-2 text-sm font-medium">Acabamento da moldura</legend>
      <FrameDetails item={item} atelier={atelier} />
      <label className="flex min-h-11 items-center justify-between gap-2 text-sm">
        Cor dos efeitos
        <input
          type="color"
          className="h-11 w-16 cursor-pointer rounded-lg bg-transparent"
          value={t.color ?? cosmeticPalette(item.preview).base.slice(0, 7)}
          onChange={(e) => onChange({ ...t, color: e.target.value })}
        />
      </label>
      {(["speed", "intensity"] as const).map((field) => (
        <label key={field} className="block text-sm">
          <span className="flex justify-between gap-2">
            {field === "speed" ? "Velocidade" : "Intensidade"}
            <span className="tabular-nums text-violet-200">{Math.round(t[field] * 100)}%</span>
          </span>
          <input
            aria-label={field === "speed" ? "Velocidade" : "Intensidade"}
            type="range"
            className="block h-9 w-full accent-violet-400"
            min={field === "speed" ? 0.5 : 0.25}
            max={field === "speed" ? 2 : 1.5}
            step={0.05}
            value={t[field]}
            onChange={(e) => onChange({ ...t, [field]: Number(e.target.value) })}
          />
        </label>
      ))}
      <p className="text-xs text-muted-foreground">
        Os ajustes afetam a moldura e seus efeitos. A foto e o ritmo de GIFs originais são
        preservados.
      </p>
      <Button variant="ghost" disabled={!item.frame_tuning} onClick={() => onChange(null)}>
        Restaurar original
      </Button>
    </fieldset>
  );
}
export function PresetForm({
  uid,
  items,
  atelier,
  busy,
}: {
  uid: string;
  items: CosmeticRow[];
  atelier: Atelier;
  busy: boolean;
}) {
  const [name, setName] = useState("");
  const qc = useQueryClient();
  const store = useMutation({
    mutationFn: editPreset,
    retry: false,
    onSuccess: async () => {
      setName("");
      await qc.invalidateQueries({ queryKey: ["atelier", uid] });
    },
  });
  return (
    <section className="space-y-2 rounded-xl border border-white/10 p-3">
      <label className="text-sm font-medium" htmlFor="preset-name">
        Guardar combinação · {atelier.presets.length}/8
      </label>
      <Input
        id="preset-name"
        maxLength={32}
        value={name}
        placeholder="Nome do visual"
        disabled={busy || store.isPending}
        onChange={(e) => {
          setName(e.target.value);
          store.reset();
        }}
      />
      <Button
        variant="secondary"
        className="w-full px-2 text-sm"
        disabled={
          busy || !name.trim() || store.isPending || !items.length || atelier.presets.length >= 8
        }
        onClick={() =>
          store.mutate({
            name: name.trim(),
            items: items.map((item) => item.id),
            tuning: items.find((i) => i.kind === "frame")?.frame_tuning ?? null,
          })
        }
      >
        <Plus size={16} />
        Guardar sem equipar
      </Button>
      {store.error && (
        <p className="text-xs text-rose-300" role="alert">
          {store.error.message}
        </p>
      )}
      {store.isSuccess && (
        <p className="text-sm text-emerald-200" role="status">
          Combinação guardada em Meus visuais.
        </p>
      )}
    </section>
  );
}
export function SavedLooks({
  atelier,
  uid,
  options,
  busy,
  onApply,
}: {
  atelier: Atelier;
  uid: string;
  options: CosmeticRow[];
  busy: boolean;
  onApply: (items: CosmeticRow[]) => void;
}) {
  const [removing, setRemoving] = useState<string | null>(null);
  const qc = useQueryClient();
  const remove = useMutation({
    mutationFn: editPreset,
    retry: false,
    onSuccess: async () => {
      setRemoving(null);
      await qc.invalidateQueries({ queryKey: ["atelier", uid] });
    },
  });
  if (!atelier.presets.length) return null;
  return (
    <section className="w-full min-w-0 border-t border-border pt-3">
      <h3 className="mb-2 text-sm font-medium">Meus visuais</h3>
      <div className="flex flex-wrap gap-2">
        {atelier.presets.map((preset) => {
          const pieces = options
            .filter((c) => preset.items.includes(c.id))
            .map((c) => (c.kind === "frame" ? { ...c, frame_tuning: preset.tuning } : c));
          const unavailable = pieces.length !== preset.items.length;
          return (
            <div
              key={preset.name}
              className="flex max-w-full min-w-0 flex-wrap items-center rounded-xl border border-violet-300/20 bg-violet-300/5"
            >
              {removing === preset.name ? (
                <>
                  <Button
                    variant="ghost"
                    className="px-2"
                    disabled={remove.isPending}
                    onClick={() => setRemoving(null)}
                  >
                    Cancelar
                  </Button>
                  <Button
                    variant="danger"
                    className="px-2"
                    disabled={remove.isPending}
                    onClick={() => remove.mutate({ deleteName: preset.name, uid })}
                  >
                    Confirmar exclusão
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    className="h-auto min-h-11 max-w-full break-all px-3 text-violet-200"
                    variant="ghost"
                    disabled={unavailable || busy || remove.isPending}
                    aria-label={"Usar visual " + preset.name}
                    onClick={() => onApply(pieces)}
                  >
                    {preset.name}
                    {unavailable ? " · Peça indisponível" : ""}
                  </Button>
                  <Button
                    variant="ghost"
                    className="w-11 px-0"
                    aria-label={"Excluir visual " + preset.name}
                    disabled={busy || remove.isPending}
                    onClick={() => {
                      setRemoving(preset.name);
                      remove.reset();
                    }}
                  >
                    <Trash2 size={15} />
                  </Button>
                </>
              )}
            </div>
          );
        })}
      </div>
      {remove.isError && <p role="alert">{remove.error.message}</p>}
    </section>
  );
}
