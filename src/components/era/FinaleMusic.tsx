import { useEffect, useRef, useState } from "react";
import { AudioLines, Pause, Play } from "lucide-react";

type Props = { uid: string; encounter: number; endsAt: string };

export function FinaleMusic({ uid, encounter, endsAt }: Props) {
  const audio = useRef<HTMLAudioElement>(null);
  const pref = "eternal:finale:paused:" + uid + ":" + encounter;
  const end = Date.parse(endsAt);
  const [expired, setExpired] = useState(() => !(end > Date.now()));
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const paused = useRef(false);

  useEffect(() => {
    const track = audio.current;
    if (!track || expired) return;
    try {
      paused.current = localStorage.getItem(pref) === "1";
    } catch {
      /* The button still works without storage. */
    }
    track.volume = 0.35;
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
        // Autoplay can require a gesture. Keep the play button available.
        void track?.play().catch(() => {});
      }
    }
    sync();
    const timeout = window.setTimeout(sync, Math.max(0, end - Date.now()));
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pagehide", stop);
    window.addEventListener("pageshow", sync);
    return () => {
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
    paused.current = !track.paused;
    try {
      if (paused.current) localStorage.setItem(pref, "1");
      else localStorage.removeItem(pref);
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
        {failed && (
          <p role="status" className="text-xs text-muted-foreground">
            Não foi possível tocar.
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
