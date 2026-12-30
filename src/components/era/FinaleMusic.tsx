import { useEffect, useRef, useState } from "react";
import { AudioLines, Pause, Play } from "lucide-react";

type Props = { uid: string; endsAt: string };

export function FinaleMusic({ uid, endsAt }: Props) {
  const audio = useRef<HTMLAudioElement>(null);
  const pref = "eternal:finale:paused:" + uid;
  const end = endsAt === "infinity" ? Infinity : Date.parse(endsAt);
  const [expired, setExpired] = useState(() => !(end > Date.now()));
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const paused = useRef(false);

  useEffect(() => {
    const track = audio.current;
    if (!track || expired) return;
    try {
      // Carry over the pause saved by the original, encounter-specific player.
      const saved = localStorage.getItem(pref);
      paused.current =
        saved === "1" ||
        (saved === null &&
          Object.keys(localStorage).some(
            (key) => key.startsWith(pref + ":") && localStorage.getItem(key) === "1",
          ));
    } catch {
      /* The button still works without storage. */
    }
    track.volume = 0.35;
    let active = true;
    function disarm() {
      document.removeEventListener("click", unlock, true);
    }
    function unlock(event: MouseEvent) {
      if (!event.isTrusted || !track || paused.current || !track.paused || document.hidden) return;
      // Internal navigation can unlock audio, except when opening the reader.
      if (event.target instanceof Element) {
        const link = event.target.closest("a");
        if (link && (link.origin !== location.origin || link.pathname.startsWith("/ler/"))) return;
        if (track.parentElement?.contains(event.target.closest("button"))) return;
      }
      disarm();
      sync();
    }
    function stop() {
      track?.pause();
    }
    function sync() {
      if (Date.now() >= end) {
        stop();
        setExpired(true);
      } else if (document.hidden || paused.current) {
        stop();
      } else {
        void track?.play().catch((error: Error) => {
          if (!active || paused.current || error.name === "AbortError") return;
          if (error.name === "NotAllowedError") {
            // Mobile browsers require play() inside a trusted gesture, before any await.
            setNeedsTap(true);
            document.addEventListener("click", unlock, true);
          } else {
            setFailed(true);
          }
        });
      }
    }
    track.addEventListener("play", disarm);
    sync();
    const timeout = Number.isFinite(end)
      ? window.setTimeout(sync, Math.max(0, end - Date.now()))
      : undefined;
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pagehide", stop);
    window.addEventListener("pageshow", sync);
    return () => {
      active = false;
      track.removeEventListener("play", disarm);
      disarm();
      window.clearTimeout(timeout);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pagehide", stop);
      window.removeEventListener("pageshow", sync);
      stop();
    };
  }, [end, expired, pref]);

  function toggle() {
    const track = audio.current;
    if (!track || Date.now() >= end) return;
    setNeedsTap(false);
    paused.current = !track.paused;
    try {
      localStorage.setItem(pref, paused.current ? "1" : "0");
    } catch {
      /* Keep the in-memory preference. */
    }
    if (paused.current) track.pause();
    else {
      setFailed(false);
      if (track.error) track.load();
      void track.play().catch((error: Error) => {
        if (error.name !== "AbortError") setFailed(true);
      });
    }
  }

  if (expired) return null;
  return (
    <section
      aria-label="Trilha do confronto final"
      className="mx-auto flex max-w-7xl items-center gap-3 border-b border-amber-300/20 bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-transparent px-4 py-2 sm:px-6"
    >
      <audio
        ref={audio}
        src="/events/proi-proi.mp3"
        loop
        preload="none"
        onPlaying={() => {
          setNeedsTap(false);
          setPlaying(true);
          setFailed(false);
        }}
        onPause={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setFailed(true);
        }}
      />
      <AudioLines size={22} className="shrink-0 text-amber-300" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-widest text-amber-200">
          Confronto final
        </p>
        <p className="text-sm font-semibold">Proi Proi</p>
        {(failed || needsTap) && (
          <p role="status" className="text-xs text-muted-foreground">
            {failed ? "Não foi possível tocar." : "Toque na tela para ouvir."}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={toggle}
        className="flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-amber-300/30 bg-amber-300/10 px-4 text-sm font-bold text-amber-100 hover:bg-amber-300/20"
      >
        {playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
        {playing ? "Pausar" : failed ? "Tentar de novo" : "Tocar"}
      </button>
    </section>
  );
}
