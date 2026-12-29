import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Archive, ArchiveRestore, Bell, BookOpen, Gift, Radio, Users } from "lucide-react";
import { formatRelativeDate } from "@/lib/format";
import { categories, groups, pulse, safeLink, type Notice } from "@/lib/pulse";
export function NoticeList({
  items,
  archived = false,
  close,
  legacy,
}: {
  items: Notice[];
  archived?: boolean;
  close?: () => void;
  legacy?: (n: Notice) => Promise<void>;
}) {
  const qc = useQueryClient(),
    navigate = useNavigate();
  const save = useMutation({
    mutationFn: async ({ row, archive }: { row: Notice[]; archive: boolean }) => {
      const n = row[0]!;
      if (legacy) await legacy(n);
      else if (archive)
        await Promise.all(
          row.map((entry) => pulse("archive", { id: entry.id, archived: !archived })),
        );
      else await pulse("mark", { ids: row.map((entry) => entry.id) });
      void qc.invalidateQueries({ queryKey: ["notifications"] });
      if (!archive) {
        close?.();
        void navigate({
          to: n.campaign ? "/pulse" : safeLink(n.link),
          ...(n.campaign ? { hash: n.campaign } : {}),
        });
      }
    },
  });
  return (
    <div className="divide-y divide-border">
      {save.isError && (
        <p role="alert" className="p-2 text-sm">
          Falha ao atualizar aviso.
        </p>
      )}
      {groups(items).map((row) => {
        const n = row[0]!,
          unread = row.some((m) => !m.read);
        const title = n.link === "/conquistas"
          ? n.title.replace(/^Conquista desbloqueada: /, "Sistema · Missão concluída · ")
          : n.title;
        const Icon =
          n.category === "reading"
            ? BookOpen
            : n.category === "gift"
              ? Gift
              : n.category === "social" || n.category === "guild"
                ? Users
                : n.category === "live"
                  ? Radio
                  : Bell;
        return (
          <div
            key={n.id}
            className={"flex items-center gap-1 p-2 " + (unread ? "bg-primary/10" : "")}
          >
            <button
              disabled={save.isPending}
              className="flex min-w-0 flex-1 items-start gap-3 rounded-xl p-2 text-left hover:bg-secondary"
              onClick={() => save.mutate({ row, archive: false })}
            >
              {n.image ? (
                <img
                  alt=""
                  src={n.image}
                  className="size-10 rounded-xl object-cover"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <Icon size={18} className="mt-1 shrink-0 text-primary" />
              )}
              <span className="min-w-0 break-words text-sm">
                <span className="block text-xs text-muted-foreground">
                  {categories[n.category]} · {formatRelativeDate(n.created_at)}
                </span>
                <strong>{title}</strong>
                {row.length > 1 && " · " + row.length + " avisos"}
                <span className="line-clamp-2 text-xs">{n.body}</span>
              </span>
            </button>
            {!legacy && (
              <button
                className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-secondary"
                aria-label={(archived ? "Restaurar " : "Arquivar ") + title}
                disabled={save.isPending}
                onClick={() => save.mutate({ row, archive: true })}
              >
                {archived ? <ArchiveRestore size={16} /> : <Archive size={16} />}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
