import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useVisibleClock } from "@/hooks/use-visible-clock";
import { action, dateAt, useBrief, type Brief } from "./api";

export function Invitation({ uid, path }: { uid: string; path: string }) {
  const { data, dataUpdatedAt } = useBrief(uid);
  const qc = useQueryClient();
  const [found, setFound] = useState("");
  const find = useMutation({
    mutationFn: async (key: string) => {
      await action("enter");
      return action("hunt", key, { value: path });
    },
    onSuccess: async () => {
      setFound(path);
      await qc.invalidateQueries({ queryKey: ["ball", uid] });
    },
  });
  if (!data?.active) return null;
  if (data.day < 1)
    return path === "/inicio" ? <BallCountdown data={data} received={dataUpdatedAt} /> : null;
  const visitor = data.hunt?.find((h) => h.path === path);
  return (
    <>
      {path === "/inicio" && (
        <Link
          to="/aniversario"
          className="relative isolate mx-auto mt-4 flex min-h-24 max-w-6xl flex-wrap items-center justify-between gap-2 overflow-hidden rounded-2xl border border-[#c1a2e055] px-6 py-4 text-[#ffe4b4]"
        >
          <img
            src={data.image || "/anniversary/castelo.webp"}
            onError={({ currentTarget }) => {
              if (currentTarget.getAttribute("src") !== "/anniversary/castelo.webp") {
                currentTarget.src = "/anniversary/castelo.webp";
              } else {
                currentTarget.hidden = true;
              }
            }}
            alt=""
            aria-hidden="true"
            width={1672}
            height={941}
            loading="eager"
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 z-0 size-full object-cover object-[center_40%]"
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 z-[1]"
            style={{ background: "linear-gradient(90deg,#130c28f7,#23134466)" }}
          />
          <span className="relative z-10">
            <strong className="block font-serif text-xl tracking-widest">THE ANNIVERSARY</strong>
            Nossa História · {dateAt(data.start, 1)} — {dateAt(data.start, 6)}
          </span>
          <b className="relative z-10">{data.day > 6 ? "Rever a celebração" : "Entrar no baile"} →</b>
        </Link>
      )}
      {visitor && (
        <button
          type="button"
          disabled={find.isPending}
          aria-label={"Encontrar " + visitor.name}
          onClick={() => find.mutate(visitor.id)}
          className="fixed right-3 bottom-28 z-30 size-12 cursor-pointer rounded-full border border-amber-200 bg-indigo-950 shadow-lg motion-safe:animate-pulse"
        >
          <img className="size-full rounded-full object-cover" src={visitor.image} alt="" />
        </button>
      )}
      {(found === path || find.isError) && (
        <button
          role="status"
          className="fixed right-3 bottom-44 z-30 rounded-xl bg-indigo-950 p-3 text-sm text-white"
          onClick={() => {
            setFound("");
            find.reset();
          }}
        >
          {find.isError
            ? "Não foi possível registrar a descoberta."
            : "Descoberta registrada no baile!"}{" "}
          ×
        </button>
      )}
    </>
  );
}

export function BallCountdown({ data, received }: { data: Brief; received: number }) {
  const { now, ref } = useVisibleClock<HTMLElement>(1000);
  const offset = data.serverTime ? Date.parse(data.serverTime) - received : 0;
  const seconds = Math.max(
    0,
    Math.ceil((Date.parse(data.start + "T00:00:00-03:00") - now - offset) / 1000),
  );
  const digits = [
    Math.floor(seconds / 86400),
    Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ];
  return (
    <section ref={ref} className="seal-clock" aria-label="Contagem regressiva de aniversário">
      <span>THE ANNIVERSARY</span>
      <div role="timer">
        {["dias", "horas", "min", "seg"].map((label, i) => (
          <span key={label}>
            <b>{String(digits[i]).padStart(2, "0")}</b>
            {label}
          </span>
        ))}
      </div>
      <small>{dateAt(data.start, 1)} · 00h de Brasília</small>
    </section>
  );
}
