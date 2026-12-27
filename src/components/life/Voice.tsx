import { useEffect, useRef, useState } from "react";
import { eternalSupabase } from "@/lib/eternal-database";
export type Clip = { mime: string; clip: string; peaks: number[] };
type Dictation = {
  lang: string;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Dictation;
  webkitSpeechRecognition?: new () => Dictation;
};
function Wave({ clip }: { clip: Clip }) {
  return (
    <div className="max-w-sm">
      <div aria-hidden className="flex h-8 items-center justify-center gap-1">
        {clip.peaks.map((v, i) => (
          <i
            key={i}
            className="w-1.5 rounded-full bg-primary"
            style={{ height: Math.max(6, v) + "%" }}
          />
        ))}
      </div>
      <audio
        className="h-11 max-w-full"
        controls
        preload="none"
        src={"data:" + clip.mime + ";base64," + clip.clip}
      />
    </div>
  );
}
export function PlayVoice({ id, spoiler }: { id: string; spoiler: boolean }) {
  const [clip, set] = useState<Clip>(),
    [message, status] = useState("");
  if (clip) return <Wave clip={clip} />;
  return (
    <button
      type="button"
      className="my-1 min-h-11 rounded-xl border px-3 text-sm"
      disabled={message === "Carregando…"}
      onClick={async () => {
        status("Carregando…");
        const { data, error } = await eternalSupabase
          .from("life_audio")
          .select("mime,peaks,clip")
          .eq("comment_id", id)
          .maybeSingle();
        if (error || !data) status("Áudio indisponível · tentar novamente");
        else set(data);
      }}
    >
      {message || (spoiler ? "⚠ Revelar áudio com spoiler" : "▶ Ouvir comentário")}
    </button>
  );
}
export function Recorder({
  value,
  set,
  transcript,
  busy,
}: {
  value: Clip | null;
  set: (v: Clip | null) => void;
  transcript: (v: string) => void;
  busy: (v: boolean) => void;
}) {
  const [seconds, time] = useState(0),
    [running, start] = useState(false),
    [msg, status] = useState(""),
    [dictate, opt] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null),
    clean = useRef(() => {}),
    alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clean.current();
    };
  }, []);
  const win = typeof window === "undefined" ? undefined : (window as SpeechWindow);
  const Recognition = win?.SpeechRecognition ?? win?.webkitSpeechRecognition;
  if (!win || typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia)
    return null;
  async function record() {
    busy(true);
    start(true);
    time(0);
    status("");
    let stream: MediaStream | undefined,
      dict: Dictation | undefined,
      clock = 0,
      limit = 0;
    let audio: AudioContext | undefined;
    function finish() {
      clearInterval(clock);
      clearTimeout(limit);
      stream?.getTracks().forEach((t) => t.stop());
      void audio?.close();
      audio = undefined;
      document.removeEventListener("visibilitychange", hidden);
    }
    function stop() {
      if (recorder.current?.state === "recording") recorder.current.stop();
    }
    function hidden() {
      if (document.hidden) stop();
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current || document.hidden) {
        finish();
        if (alive.current) {
          busy(false);
          start(false);
        }
        return;
      }
      const mime = ["audio/webm", "audio/mp4", "audio/ogg"].find((s) =>
        MediaRecorder.isTypeSupported(s),
      );
      if (!mime) throw Error();
      const rec = new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 32000 });
      recorder.current = rec;
      const chunks: Blob[] = [];
      const peaks = Array<number>(24).fill(0);
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      rec.onstop = async () => {
        finish();
        if (!alive.current) return;
        try {
          dict?.stop();
        } catch {
          /* already stopped */
        }
        const blob = new Blob(chunks, { type: mime });
        if (blob.size > 260000 || blob.size < 60) {
          status("Grave outro áudio mais curto ou tente outro navegador.");
          start(false);
          busy(false);
          return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
          if (!alive.current) return;
          const clip = String(reader.result).split(",")[1];
          if (clip) set({ mime, peaks, clip });
          else status("Falha ao preparar áudio.");
          busy(false);
          start(false);
        };
        reader.readAsDataURL(blob);
      };
      clean.current = () => {
        stop();
        dict?.abort();
        finish();
      };
      audio = new AudioContext();
      const analyser = audio.createAnalyser();
      analyser.fftSize = 512;
      audio.createMediaStreamSource(stream).connect(analyser);
      const samples = new Uint8Array(512);
      const begin = performance.now();
      rec.start();
      document.addEventListener("visibilitychange", hidden);
      clock = window.setInterval(() => {
        const ms = performance.now() - begin;
        time(Math.floor(ms / 1000));
        analyser.getByteTimeDomainData(samples);
        const i = Math.min(23, Math.floor(ms / 500));
        peaks[i] = Math.max(peaks[i]!, Math.min(100, Math.max(...samples) - Math.min(...samples)));
      }, 80);
      limit = window.setTimeout(stop, 12000);
      if (dictate && Recognition) {
        try {
          dict = new Recognition();
          dict.lang = "pt-BR";
          dict.continuous = true;
          dict.onresult = (e) => {
            if (alive.current && recorder.current === rec)
              transcript(
                Array.from(e.results, (r) => r[0]?.transcript ?? "")
                  .join(" ")
                  .slice(0, 2000),
              );
          };
          dict.start();
        } catch {
          status("Transcrição indisponível. Escreva uma legenda.");
        }
      }
    } catch {
      finish();
      if (alive.current) {
        busy(false);
        start(false);
        status("Não foi possível gravar. Confira a permissão do microfone.");
      }
    }
  }
  return (
    <div className="space-y-1 text-xs">
      {value ? (
        <>
          <Wave clip={value} />
          <button type="button" className="min-h-10 underline" onClick={() => set(null)}>
            Descartar áudio
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            className="min-h-11 rounded-lg border px-3"
            onClick={() => {
              if (running) {
                if (recorder.current?.state === "recording") recorder.current.stop();
              } else void record();
            }}
          >
            {running ? "■ Parar · " + seconds + "/12 s" : "● Gravar voz · até 12 s"}
          </button>
          {Recognition && !running && (
            <label className="ml-2">
              <input type="checkbox" checked={dictate} onChange={(e) => opt(e.target.checked)} />{" "}
              Transcrever na legenda (o navegador pode enviar áudio ao serviço de voz)
            </label>
          )}
        </>
      )}
      {msg && <p role="status">{msg}</p>}
    </div>
  );
}
