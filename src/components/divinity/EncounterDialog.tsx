import { useState, type CSSProperties } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogTrigger,
  DialogTitle,
  DialogContent,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import { CelestialSeal } from "./Seal";
import {
  choices,
  colors,
  divine,
  gods,
  pets,
  stages,
  stories,
  thrones,
  type Encounter,
} from "./data";

type Props = { event: Encounter; close: () => void } | { index: number };

export function EncounterDialog(props: Props) {
  const event = "event" in props ? props.event : undefined;
  const kind = event?.kind ?? "choose";
  const id = "index" in props ? props.index : props.event.id;
  const [pick, setPick] = useState(0);
  const [confirm, ask] = useState(false);
  const qc = useQueryClient();
  const story = stories[id - 1]!;
  const god = gods[id - 1]!;
  const save = useMutation({
    mutationFn: () =>
      divine(kind === "pet" ? "equip" : kind, kind === "choose" ? id * 10 + pick : id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["divinity"] });
      void qc.invalidateQueries({ queryKey: ["divine-marks"] });
    },
    retry: false,
  });
  const [label, title, detail, action, receipt, star] = (
    {
      choose: [
        "O destino chamou você",
        story[1],
        "Escolha permanente. Você também pode decidir mais tarde no RPG.",
        "Confirmar escolha",
        story[pick + 1],
        "#ffe09d",
      ],
      pledge: [
        "Convite de uma constelação",
        god[0],
        confirm
          ? "Este será seu único patrono. O contrato é permanente."
          : "Uma presença acompanhou sua leitura. Em troca do seu juramento, ela oferece " +
            god[2] +
            ".",
        confirm ? "Confirmar contrato permanente" : "Examinar contrato",
        "Juramento firmado. Leia mais " + god[3] + " capítulos para poder encontrar a relíquia.",
        "#eeabff",
      ],
      ascend: [
        "Ascensão disponível",
        stages[id],
        "Sua alma rompeu o limite de " +
          stages[id - 1] +
          ". Ascenda e receba " +
          (id + 1) +
          " fragmentos.",
        "Aceitar ascensão",
        "Novo estágio alcançado · +" + (id + 1) + " fragmentos",
        colors[id],
      ],
      mission: [
        "Juramento cumprido",
        god[4],
        god[0] +
          " reconheceu suas " +
          god[3] +
          " leituras após o contrato. Uma relíquia aguarda você.",
        "Receber relíquia",
        "Relíquia recebida · +3 de poder e 4 fragmentos",
        "#ffc880",
      ],
      authority: [
        "Um trono chamou você",
        "Autoridade · " + thrones[id],
        "Você pode ocupar este trono até segunda-feira. Se adiar, o convite fica em Poder enquanto o trono estiver livre. Só é possível ocupar um por semana.",
        "Aceitar autoridade",
        "O trono é seu até a próxima segunda-feira.",
        "#ffe29e",
      ],
      pet: [
        "Um familiar encontrou você",
        pets[id],
        "Uma criatura atravessou as páginas e entrou para sua coleção. Você não gastou fragmentos.",
        "Equipar familiar",
        "Seu novo familiar vai acompanhar suas leituras.",
        "#6cead4",
      ],
    } as const
  )[kind];
  return (
    <Dialog
      defaultOpen={!!event}
      onOpenChange={(open) => {
        if (!open && "close" in props) props.close();
      }}
    >
      {!event && (
        <DialogTrigger className="min-h-11 rounded-xl border border-amber-300/30 px-3 text-sm font-bold text-amber-200">
          {save.isSuccess ? "Ver decisão" : "Escolher destino"}
        </DialogTrigger>
      )}
      <DialogContent
        style={
          {
            "--star": star,
            background:
              "radial-gradient(ellipse at 50% 24%,color-mix(in srgb,var(--star) 12%,transparent),transparent 54%),#0d0c1e",
          } as CSSProperties
        }
        className="max-h-[91dvh] w-[calc(100%-1.75rem)] max-w-md gap-2 overflow-auto overscroll-contain rounded-2xl border-[var(--star)] p-4 text-center text-stone-100 sm:p-6"
      >
        {event && (
          <>
            <span className="px-5 font-mono text-xs uppercase tracking-widest text-[var(--star)]">
              [ Notificação do Sistema ]
            </span>
            <div className="mx-auto motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-500 [&_.dv-seal]:w-[clamp(84px,17dvh,154px)]">
              <CelestialSeal
                stage={kind === "ascend" ? id : event.stage}
                pet={kind === "pet" ? id : 0}
                level={1}
              />
            </div>
            <span className="text-xs font-bold uppercase tracking-widest text-[var(--star)]">
              {label}
            </span>
          </>
        )}
        <DialogTitle className="text-balance leading-tight">{title}</DialogTitle>
        <DialogDescription className="text-stone-300">
          {save.isSuccess ? "Gravado no grimório" : detail}
        </DialogDescription>
        {save.isSuccess ? (
          <strong role="status">{receipt}</strong>
        ) : (
          <>
            {kind === "choose" &&
              choices.map((hint, i) => (
                <button
                  type="button"
                  key={hint}
                  disabled={save.isPending}
                  aria-pressed={pick === i + 1}
                  className="min-h-11 rounded-xl border border-white/20 p-2.5 text-left aria-pressed:border-amber-300 aria-pressed:bg-amber-300/10"
                  onClick={() => setPick(i + 1)}
                >
                  {story[i + 2]}
                  <span className="block text-xs text-amber-100">{hint}</span>
                </button>
              ))}
            {event && (
              <span className="my-1 font-mono text-xs text-[var(--star)]">
                {event.total} cap. validados ·{" "}
                {event.guaranteed ? "Encontro garantido" : "Chance de " + event.chance + "%"}
              </span>
            )}
            {save.isError && (
              <p role="alert">
                {kind === "authority"
                  ? "O trono pode ter sido ocupado ou o convite pode ter expirado. Confira Poder no RPG."
                  : "Confira o grimório no RPG. A ação pode já ter sido registrada."}
              </p>
            )}
            <button
              type="button"
              disabled={(kind === "choose" && !pick) || save.isPending}
              className="min-h-11 rounded-xl bg-[var(--star)] px-2 font-bold text-slate-950 disabled:opacity-50"
              onClick={() => (kind === "pledge" && !confirm ? ask(true) : save.mutate())}
            >
              {action}
            </button>
          </>
        )}
        <DialogClose className="min-h-11 text-sm text-stone-300 hover:text-white">
          Continuar lendo
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
