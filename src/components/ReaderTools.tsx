import { useEffect, useState, useRef, type RefObject } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { currentRoom } from "@/lib/peers";
import { fetchChapterPages } from "@/lib/api";
import { compactPage } from "@/lib/compact-pages";
import type { Chapter } from "@/lib/types";
import { Button } from "./common/EButton";

type Page = { id: string; image_url: string; page_number: number };
const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const store = (key: string, s: string) => {
  try {
    localStorage.setItem(key, s);
  } catch {
    /* session only */
  }
};

export function useReaderTools(
  uid: string,
  chapter: string,
  pages: Page[],
  content: RefObject<HTMLDivElement | null>,
  settings: boolean,
  economy: boolean,
  active: number,
  next: Chapter | undefined,
  marathon: boolean,
) {
  const key = "eternal:v4:" + uid;
  const [amoled, setDark] = useState(() => read(key + ":dark") === "yes");
  const [compact, setQuality] = useState(() => read(key + ":quality") === "compact");
  const [continuous, setFlow] = useState(() => read(key + ":flow") === "yes");
  const [speed, setSpeed] = useState(() =>
    Math.min(140, Math.max(10, Number(read(key + ":speed")) || 45)),
  );
  const [running, play] = useState(false);
  const [marks, setMarks] = useState<string[]>(() => {
    try {
      const data = JSON.parse(read(key + ":" + chapter) || "[]");
      return pages.filter((p) => Array.isArray(data) && data.includes(p.id)).map((p) => p.id);
    } catch {
      return [];
    }
  });
  const qc = useQueryClient();
  const nearEnd = active >= Math.floor(pages.length * 0.8) && active > 0;
  useEffect(() => {
    if (
      !nearEnd ||
      !next ||
      (!continuous && !marathon) ||
      economy ||
      document.hidden ||
      !navigator.onLine ||
      Date.parse(next.published_at) > Date.now() ||
      currentRoom(uid, chapter)
    )
      return;
    let alive = true;
    const timer = setTimeout(() => {
      void qc
        .fetchQuery({
          queryKey: ["pages", next.id],
          queryFn: () => fetchChapterPages(next.id),
          staleTime: 300000,
          retry: false,
        })
        .then((rows) => {
          if (alive && rows[0] && !document.hidden && !compact) {
            const preload = new Image();
            preload.fetchPriority = "low";
            preload.src = rows[0].image_url;
          }
        })
        .catch(() => {});
    }, 400);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [
    uid,
    chapter,
    nearEnd,
    continuous,
    marathon,
    compact,
    economy,
    next,
    qc,
  ]);
  useEffect(() => {
    if (!running || settings) return;
    let last = performance.now(),
      step = 0,
      frame = 0;
    const pause = () => play(false);
    const move = (now: number) => {
      const root = content.current;
      if (
        !root ||
        document.hidden ||
        root.getBoundingClientRect().bottom <= innerHeight ||
        document.querySelector('[role="dialog"],[role="alertdialog"]')
      ) {
        pause();
        return;
      }
      step += (Math.min(60, now - last) * speed) / 1000;
      last = now;
      const pixels = Math.floor(step);
      if (pixels > 0) {
        window.scrollBy({ top: pixels, behavior: "instant" });
        step -= pixels;
      }
      frame = requestAnimationFrame(move);
    };
    frame = requestAnimationFrame(move);
    window.addEventListener("wheel", pause, { passive: true });
    window.addEventListener("touchstart", pause, { passive: true });
    window.addEventListener("keydown", pause);
    document.addEventListener("visibilitychange", pause);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("wheel", pause);
      window.removeEventListener("touchstart", pause);
      window.removeEventListener("keydown", pause);
      document.removeEventListener("visibilitychange", pause);
    };
  }, [running, speed, settings, content]);
  const marked = pages[active]?.id;
  return {
    amoled,
    compact,
    continuous,
    speed,
    running,
    play,
    marks,
    marked,
    toggleDark: () => {
      store(key + ":dark", amoled ? "no" : "yes");
      setDark(!amoled);
    },
    toggleFlow: () => {
      store(key + ":flow", continuous ? "no" : "yes");
      setFlow(!continuous);
    },
    toggleQuality: () => {
      store(key + ":quality", compact ? "original" : "compact");
      setQuality(!compact);
    },
    rate: (v: number) => {
      store(key + ":speed", String(v));
      setSpeed(v);
    },
    mark: () => {
      if (!marked) return;
      const ids = marks.includes(marked) ? marks.filter((x) => x !== marked) : [...marks, marked];
      setMarks(ids);
      store(key + ":" + chapter, JSON.stringify(ids));
    },
  };
}

export function ReaderTools({
  tools: t,
  slug,
  num,
  pages,
  close,
  jump,
}: {
  tools: ReturnType<typeof useReaderTools>;
  slug: string;
  num: number;
  pages: Page[];
  close: () => void;
  jump: (i: number) => void;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-3 text-sm space-y-3">
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["AMOLED", t.amoled, t.toggleDark],
            ["Leitura contínua", t.continuous, t.toggleFlow],
            ["Imagem compacta", t.compact, t.toggleQuality],
          ] as const
        ).map(([name, yes, toggle]) => (
          <Button
            key={name}
            variant={yes ? "primary" : "secondary"}
            size="sm"
            aria-pressed={yes}
            onClick={toggle}
          >
            {name}
          </Button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        {t.compact
          ? "Otimiza páginas estáticas no aparelho para poupar memória. O download original continua necessário."
          : "Qualidade original."}{" "}
        {t.continuous &&
          "Após a confirmação, role até o próximo capítulo para abrir sem contagem. Substitui a maratona."}
      </p>
      <label className="block">
        Velocidade · {t.speed} px/s
        <input
          type="range"
          className="block w-full"
          min="10"
          max="140"
          step="5"
          value={t.speed}
          onChange={(e) => t.rate(Number(e.target.value))}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          onClick={() => {
            close();
            t.play(!t.running);
          }}
        >
          {t.running ? "Pausar rolagem" : "Iniciar rolagem"}
        </Button>
        <Button size="sm" variant="secondary" onClick={t.mark}>
          {t.marked && t.marks.includes(t.marked) ? "Remover marcador" : "Marcar página"}
        </Button>
        {pages.map(
          (p, i) =>
            t.marks.includes(p.id) && (
              <Button
                size="sm"
                variant="outline"
                key={p.id}
                onClick={() => {
                  close();
                  requestAnimationFrame(() => jump(i));
                }}
              >
                Página {p.page_number}
              </Button>
            ),
        )}
      </div>
      <OfflineDownload slug={slug} num={num} pages={pages} compact={t.compact} />
    </div>
  );
}

async function allowed(slug: string) {
  const { data, error } = await supabase.rpc("rupture_offline", { p_slug: slug });
  if (error) throw error;
  return data === true;
}
function OfflineDownload({
  slug,
  num,
  pages,
  compact,
}: {
  slug: string;
  num: number;
  pages: Page[];
  compact: boolean;
}) {
  const access = useQuery({
    queryKey: ["offline-right", slug],
    queryFn: () => allowed(slug),
    retry: false,
    staleTime: 30000,
  });
  const [note, say] = useState(""),
    [busy, set] = useState(false);
  const ref = useRef<AbortController | null>(null);
  useEffect(() => () => ref.current?.abort(), []);
  async function download() {
    if (ref.current) return;
    const ctrl = new AbortController();
    ref.current = ctrl;
    set(true);
    const parts: BlobPart[] = [
      `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Eternal · Cap. ${num}</title><style>body{margin:auto;max-width:900px;background:#000;color:#fff;font:16px system-ui}img{width:100%;display:block}</style><h1>Eternal · Cap. ${num}</h1>`,
    ];
    try {
      if (!(await allowed(slug))) throw new Error();
      let total = 0;
      for (const p of pages) {
        say("Preparando página " + p.page_number + " de " + pages.length);
        const res = await fetch(p.image_url, {
          signal: ctrl.signal,
          referrerPolicy: "no-referrer",
        });
        if (!res.ok) throw new Error();
        const original = await res.blob();
        if (!/^image\/(webp|jpeg|png|gif|avif|apng|bmp)$/.test(original.type)) throw new Error();
        const blob = compact ? await compactPage(original, ctrl.signal) : original;
        total += blob.size;
        if (total > 96 * 1024 * 1024) {
          say("O arquivo excede 96 MB. Tente a qualidade compacta.");
          return;
        }
        const url = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        parts.push(
          new Blob(['<img loading="lazy" alt="Página ' + p.page_number + '" src="', url, '">']),
        );
      }
      if (ctrl.signal.aborted) return;
      const anchor = document.createElement("a");
      anchor.href = URL.createObjectURL(new Blob(parts, { type: "text/html;charset=utf-8" }));
      anchor.download = slug + "-" + num + ".html";
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(anchor.href), 30000);
      say("Arquivo preparado. Abra o HTML nos downloads para ler sem internet.");
    } catch {
      say(
        ctrl.signal.aborted
          ? "Download cancelado."
          : "Não foi possível preparar a cópia. Confira a permissão e a conexão.",
      );
    } finally {
      ref.current = null;
      set(false);
    }
  }
  if (access.data !== true && !busy) return null;
  return (
    <div>
      <Button
        size="sm"
        variant="outline"
        onClick={() => (busy ? ref.current?.abort() : void download())}
      >
        {busy ? "Cancelar download" : "Baixar para ler offline"}
      </Button>
      <p role="status" className="text-xs mt-1">
        {note ||
          "Cópia pessoal em HTML. Fotos e progresso da conta não são incluídos. Fechar o painel cancela o preparo."}
      </p>
    </div>
  );
}

export function ContinueReading({
  uid,
  current,
  next,
  slug,
  flush,
}: {
  uid: string;
  current: string;
  next: Chapter;
  slug: string;
  flush: () => void;
}) {
  const [cancel, stop] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  useEffect(() => {
    if (cancel) return;
    let fired = false;
    // Require a forward gesture after confirmation. No automatic chains in unattended tabs.
    function advance() {
      const rect = ref.current?.getBoundingClientRect();
      if (
        !rect ||
        fired ||
        rect.top > innerHeight * 0.88 ||
        rect.bottom < 0 ||
        document.hidden ||
        !navigator.onLine ||
        currentRoom(uid, current) ||
        document.querySelector(
          '[role="dialog"],[role="alertdialog"],[aria-label="Configurações do leitor"][aria-expanded=true]',
        )
      )
        return;
      fired = true;
      flush();
      void navigate({
        to: "/ler/$obra/$capitulo",
        params: { obra: slug, capitulo: String(next.number) },
      });
    }
    let y = 0;
    const start = (e: TouchEvent) => {
      y = e.touches[0]?.clientY ?? 0;
    };
    const touch = (e: TouchEvent) => {
      if (y - (e.changedTouches[0]?.clientY ?? y) > 30) advance();
    };
    const wheel = (e: WheelEvent) => {
      if (e.deltaY > 0 && !e.ctrlKey) advance();
    };
    window.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchend", touch, { passive: true });
    window.addEventListener("wheel", wheel, { passive: true });
    return () => {
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchend", touch);
      window.removeEventListener("wheel", wheel);
    };
  }, [cancel, uid, current, next.number, slug, flush, navigate]);
  return cancel ? null : (
    <div
      ref={ref}
      className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm bg-card"
    >
      <b>Continue rolando para o capítulo {next.number}</b>
      <Button size="sm" variant="secondary" onClick={() => stop(true)}>
        Ficar aqui
      </Button>
    </div>
  );
}
