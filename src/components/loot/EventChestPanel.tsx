import { Link } from "@tanstack/react-router";
import { Check, Gift } from "lucide-react";
import type { ReactNode } from "react";
import { useEventChest } from "@/hooks/useEventChest";
import { VaultChest } from "./VaultChest";
import { eventChestStyle } from "@/lib/event-chests";

type Event = NonNullable<ReturnType<typeof useEventChest>>;
const deadline = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function EventChestPanel({
  event,
  name,
  children,
}: {
  event: Event;
  name: string;
  children: ReactNode;
}) {
  const { chapters, steps } = event;
  const next = steps.find((step) => step > chapters);
  const remaining = next ? next - chapters : 0;
  const { color } = eventChestStyle(event.kind);
  return (
    <section
      aria-label="Baú especial do evento"
      className="relative isolate overflow-hidden rounded-2xl border p-4 text-white sm:p-5"
      style={{
        borderColor: color + "55",
        background: `radial-gradient(ellipse at 100% 0%,${color}32,transparent 62%),#110f21`,
      }}
    >
      <div className="grid grid-cols-[1fr_6rem] items-center gap-x-2 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-x-6">
        <div className="col-start-2 row-start-1 sm:col-start-1 sm:row-span-2">
          <VaultChest rarity="legendary" eventKind={event.kind} color={color} />
        </div>
        <div className="col-start-1 row-start-1 min-w-0 sm:col-start-2">
          <p className="flex items-center gap-2 text-xs font-bold" style={{ color }}>
            <Gift aria-hidden className="size-4 shrink-0" />
            <span className="break-words">{event.name}</span>
          </p>
          <h2 className="mt-1 break-words text-lg font-bold leading-tight sm:text-2xl">{name}</h2>
          <p className="mt-1 text-xs text-white/75">
            {event.endsAt
              ? `Até ${deadline.format(new Date(event.endsAt))} (Brasília)`
              : "Enquanto o evento estiver ativo"}
          </p>
        </div>
        <div className="col-span-2 mt-4 min-w-0 sm:col-span-1 sm:col-start-2">
          <ol className="flex gap-2" aria-label="Metas do evento">
            {steps.map((step, index) => {
              const done = chapters >= step;
              const previous = steps[index - 1] ?? 0;
              const fill = Math.min(1, Math.max(0, (chapters - previous) / (step - previous)));
              return (
                <li key={step} className="min-w-0 flex-1">
                  <span className="block h-1.5 overflow-hidden rounded-full bg-white/15">
                    <span
                      className="block h-full rounded-full"
                      style={{ background: color, width: fill * 100 + "%" }}
                    />
                  </span>
                  <span
                    className="mt-1.5 flex items-center gap-1 text-xs font-semibold"
                    style={{ color: done ? color : "#e9e6f4" }}
                  >
                    {done && <Check className="size-3.5" aria-label="Recebido" />}
                    {step} {step === 1 ? "capítulo" : "capítulos"}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="mt-3 text-sm font-semibold" role="status">
            {next
              ? `Leia mais ${remaining} ${remaining === 1 ? "capítulo novo" : "capítulos novos"} para ganhar um baú.`
              : "Você ganhou todos os baús deste evento!"}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-white/70">
            Cada meta envia um baú para o inventário, fora do limite diário. Você pode abrir depois
            que o evento acabar.
          </p>
        </div>
      </div>
      {children}
    </section>
  );
}

export function EventReadReward({ userId, chapterId }: { userId: string; chapterId: string }) {
  const event = useEventChest(userId);
  if (!event || event.lastChapter !== chapterId || !event.steps.includes(event.chapters))
    return null;
  return (
    <Link
      to="/loja"
      search={{ aba: "baus" }}
      className="mt-2 flex min-h-11 items-center gap-2 rounded-xl border border-amber-300/20 bg-amber-300/10 px-3 py-2 text-sm font-bold text-amber-100 hover:underline"
    >
      <Gift aria-hidden className="size-5 shrink-0" />
      <span className="min-w-0 break-words">Você ganhou um baú de evento! Ver em Meus baús →</span>
    </Link>
  );
}
