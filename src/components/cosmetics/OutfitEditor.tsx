import { FrameControls, PresetForm, SavedLooks, SetHint } from "./FrameControls";
import { styled, applyStyledOutfit, type Atelier } from "@/lib/atelier";
import { memo, useDeferredValue, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Pause, Play, Sparkles } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { Field, Select } from "@/components/common/EInput";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import {
  CosmeticStudioHeader,
  CosmeticStudioPreview,
  type StudioProfile,
} from "./CosmeticStudioPreview";
import { KIND_LABEL, RARITY_LABEL, type CosmeticRow } from "@/lib/cosmetics";
import { refreshCosmetics, saveOutfit } from "@/lib/cosmetic-collections";

type Props = {
  atelier: Atelier | null | undefined;
  profile: StudioProfile;
  equipped: CosmeticRow[];
  options: CosmeticRow[];
};
const Preview = memo(CosmeticStudioPreview);
const ids = (items: CosmeticRow[]) => items.map((item) => item.id).sort();
export function OutfitEditor({ profile, equipped, options, atelier }: Props) {
  const qc = useQueryClient();
  const [draft, setDraft] = useState<CosmeticRow[] | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [initial, setInitial] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);
  const save = useMutation({
    mutationFn: async ({ before, items }: { before: string[]; items: CosmeticRow[] }) => {
      const frame = items.find((c) => c.kind === "frame");
      if (atelier?.thresholds)
        return applyStyledOutfit(
          before,
          ids(items),
          frame?.id ?? "",
          frame?.frame_tuning ?? null,
          true,
        );
      if (frame && atelier)
        return applyStyledOutfit(before, ids(items), frame.id, frame.frame_tuning ?? null);
      return saveOutfit(before, ids(items));
    },
    onSuccess: async () => {
      await refreshCosmetics(qc);
      setDraft(null);
    },
    onError: () => void qc.invalidateQueries({ queryKey: ["cosmetics"] }),
    retry: false,
  });
  const preview = useDeferredValue(draft);
  const banner = draft?.find((c) => c.kind === "banner");
  const changePersonal = !!profile.gif_banner_equipped && !!banner && !initial.includes(banner.id);
  const frame = draft?.find((item) => item.kind === "frame");
  const changed =
    !!draft &&
    (ids(draft).join() !== initial.join() ||
      JSON.stringify(frame?.frame_tuning ?? null) !==
        JSON.stringify(equipped.find((c) => c.kind === "frame")?.frame_tuning ?? null));
  const apply = (items: CosmeticRow[]) => {
    setEditing(null);
    const before = ids(equipped);
    if (
      profile.gif_banner_equipped &&
      items.some((c) => c.kind === "banner" && !before.includes(c.id))
    ) {
      setInitial(before);
      setDraft(items);
      setPaused(false);
      save.reset();
    } else save.mutate({ before, items });
  };
  const slots = Object.entries(KIND_LABEL).filter(([kind]) =>
    options.some((item) => item.kind === kind),
  );
  return (
    <div className="surface-panel mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
      <div className="min-w-0">
        <h2 className="font-semibold">Meu visual</h2>
        <p className="mt-1 text-sm text-muted-foreground" role="status">
          {save.isSuccess
            ? "Visual salvo no seu perfil."
            : "Combine as peças do inventário e confira o resultado antes de salvar."}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Link
          className="inline-flex min-h-11 items-center text-sm text-primary hover:underline"
          to="/loja"
          search={{ aba: "colecoes" }}
        >
          Ver coleções
        </Link>
        <Dialog
          open={!!draft}
          onOpenChange={(open) => {
            if (save.isPending) return;
            if (open) {
              setEditing(null);
              setInitial(ids(equipped));
              setDraft(equipped);
              setPaused(false);
              save.reset();
            } else setDraft(null);
          }}
        >
          <DialogTrigger asChild>
            <Button disabled={save.isPending}>
              <Sparkles size={16} aria-hidden />
              Montar visual
            </Button>
          </DialogTrigger>
          {draft && (
            <DialogContent className="cosmetic-studio-dialog outfit-dialog max-h-[92dvh] w-[calc(100%_-_1.5rem)] max-w-4xl overflow-y-auto rounded-2xl p-0 [&>button:last-child]:hidden">
              <CosmeticStudioHeader
                title="Montar visual"
                description="Escolha uma peça por categoria. Selecione Sem item para remover."
                busy={save.isPending}
              />
              <div className="grid min-w-0 gap-4 p-4 sm:p-5 md:grid-cols-2">
                <div className="min-w-0">
                  <Preview
                    profile={profile}
                    outfit={preview ?? draft}
                    showPersonalBanner={!changePersonal}
                    paused={paused}
                  />
                  <Button variant="ghost" onClick={() => setPaused(!paused)}>
                    {paused ? <Play size={16} /> : <Pause size={16} />}
                    {paused ? "Reproduzir" : "Pausar animações"}
                  </Button>
                  {atelier && frame && (
                    <FrameControls
                      item={frame}
                      atelier={atelier}
                      busy={save.isPending}
                      onChange={(tuning) => {
                        setDraft(
                          draft.map((c) => (c.kind === "frame" ? styled(c, atelier, tuning) : c)),
                        );
                        save.reset();
                      }}
                    />
                  )}
                  <SetHint pieces={draft} />
                </div>
                <div className="grid min-w-0 content-start gap-3">
                  {!slots.length && (
                    <p>
                      Adquira uma peça na loja para começar. Cada coleção inicial tem um ícone
                      gratuito.
                    </p>
                  )}
                  {slots.map(([kind, name]) => (
                    <Field key={kind} htmlFor={"outfit-" + kind} label={name}>
                      <Select
                        className="min-w-0 truncate"
                        id={"outfit-" + kind}
                        disabled={save.isPending}
                        value={draft.find((c) => c.kind === kind)?.id ?? ""}
                        onChange={(e) => {
                          const choice = options.find(
                            (c) => c.kind === kind && c.id === e.target.value,
                          );
                          const next = draft.filter((c) => c.kind !== kind);
                          setDraft(choice ? [...next, choice] : next);
                          save.reset();
                        }}
                      >
                        <option value="">Sem item</option>
                        {options
                          .filter((c) => c.kind === kind)
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} · {RARITY_LABEL[c.rarity]}
                            </option>
                          ))}
                      </Select>
                    </Field>
                  ))}
                  {atelier && (
                    <PresetForm
                      editing={editing}
                      atelier={atelier}
                      uid={profile.id}
                      busy={save.isPending}
                      items={draft}
                    />
                  )}
                  {changePersonal && (
                    <p className="text-sm text-muted-foreground">
                      Seu banner pessoal será desativado. O arquivo continuará disponível.
                    </p>
                  )}
                </div>
              </div>
              <footer className="sticky bottom-0 z-10 flex flex-wrap justify-end gap-2 border-t border-border bg-background p-3">
                {save.error && (
                  <p role="alert" className="w-full text-sm text-destructive">
                    {save.error.message}
                  </p>
                )}
                <Button variant="ghost" disabled={save.isPending} onClick={() => setDraft(null)}>
                  Cancelar
                </Button>
                <Button
                  disabled={!changed || save.isPending}
                  onClick={() => save.mutate({ before: initial, items: draft })}
                >
                  {save.isPending ? "Salvando…" : "Salvar visual"}
                </Button>
              </footer>
            </DialogContent>
          )}
        </Dialog>
      </div>
      {atelier && (
        <SavedLooks
          atelier={atelier}
          uid={profile.id}
          options={options}
          busy={save.isPending}
          onView={(name, items) => {
            setInitial(ids(equipped));
            setDraft(items);
            setEditing(name);
            setPaused(false);
            save.reset();
          }}
          onApply={apply}
        />
      )}
      {!draft && save.isError && (
        <p role="alert" className="text-sm text-rose-300">
          {save.error.message}
        </p>
      )}
    </div>
  );
}
