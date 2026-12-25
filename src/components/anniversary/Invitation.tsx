import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { action, dateAt, useBrief } from "./api";

export function Invitation({ uid, path }: { uid: string; path: string }) {
  const { data } = useBrief(uid);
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
  const visitor = data.hunt?.find((h) => h.path === path);
  return (
    <>
      {path === "/inicio" && (
        <Link
          to="/aniversario"
          className="mx-auto mt-4 flex min-h-24 max-w-6xl flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#c1a2e055] px-6 py-4 text-[#ffe4b4]"
          style={{
            background: `linear-gradient(90deg,#130c28f7,#23134466),url("${data.image}") center 40%/cover`,
          }}
        >
          <span>
            <strong className="block font-serif text-xl tracking-widest">THE ANNIVERSARY</strong>
            Nossa História · {dateAt(data.start, 1)} — {dateAt(data.start, 6)}
          </span>
          <b>
            {data.day < 1
              ? "Abrir convite"
              : data.day > 6
                ? "Rever a celebração"
                : "Entrar no baile"}{" "}
            →
          </b>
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
