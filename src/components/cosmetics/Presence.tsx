import { useEffect, useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Crown, Gem, Heart, Music, Sparkles, Swords } from "lucide-react";
import { KIND_LABEL, RARITY_LABEL } from "@/lib/cosmetics";
import {
  type Choice,
  type Scene,
  type Pieces,
  labels,
  tones,
  songs,
  defaults,
  standard,
  db,
} from "@/lib/presence";
import "./presence.css";
export function PresenceEditor({
  scene,
  pieces,
  books,
}: {
  scene: Scene;
  pieces: Pieces;
  books: { id: string; title: string }[];
}) {
  const qc = useQueryClient();
  const [draft, setDraft] = useState<Choice | null>(null);
  const value = draft ?? scene.choice;
  const save = useMutation({
    mutationFn: async (v: Choice) => {
      const { error } = await db.from("profile_presence").upsert({ ...v, user_id: scene.id });
      if (error) throw error;
      return v;
    },
    onSuccess: (v) => {
      qc.setQueryData(["presence", scene.id], v);
      scene.preview(null);
      setDraft(null);
    },
  });
  function update(change: Partial<Choice>) {
    const next = { ...value, ...change };
    if (scene.monarch && !next.styles.includes("quiet")) next.styles = [...next.styles, "quiet"];
    setDraft(next);
    scene.preview(next);
    save.reset();
  }
  const editor = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (scene.available && location.hash === "#presenca" && editor.current) {
      editor.current.open = true;
      editor.current.scrollIntoView({ block: "start" });
    }
  }, [scene.available]);
  if (!scene.available) return null;
  return (
    <details ref={editor} id="presenca" className="pr-editor">
      <summary>
        <Sparkles size={17} /> Personalizar presença <span>{draft ? "Prévia" : "Editar"}</span>
      </summary>
      <fieldset disabled={save.isPending}>
        <p>
          Experimente no perfil acima. Só você vê a prévia até salvar. Selecione as conquistas na
          seção abaixo.
        </p>
        <div className="pr-options">
          {Object.entries(labels).map(([key, label]) => (
            <label key={key}>
              <input
                type="checkbox"
                checked={value.styles.includes(key)}
                onChange={(e) =>
                  update({
                    styles: e.target.checked
                      ? [...value.styles, key]
                      : value.styles.filter((k) => k !== key),
                  })
                }
              />
              {label}
            </label>
          ))}
        </div>
        <div className="pr-options">
          <label>
            Energia
            <select
              value={value.palette}
              onChange={(e) => update({ palette: e.target.value as Choice["palette"] })}
            >
              {["Ametista", "Gelo", "Fogo", "Rosa"].map((s, i) => (
                <option key={s} value={Object.keys(tones)[i]}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label>
            Trilha
            <select
              value={value.melody === "umbra" && !scene.monarch ? "stars" : value.melody}
              onChange={(e) =>
                update({
                  melody: e.target.value as Choice["melody"],
                  styles: [...new Set([...value.styles, "music"])],
                })
              }
            >
              {Object.entries(songs)
                .filter(([key]) => key !== "umbra" || scene.monarch)
                .map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Obra em destaque
            <select
              value={value.favorite ?? ""}
              onChange={(e) => update({ favorite: e.target.value || null })}
            >
              <option value="">Sem destaque</option>
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Peça em destaque
            <select
              value={value.spotlight ?? ""}
              onChange={(e) => update({ spotlight: e.target.value || null })}
            >
              <option value="">Sem destaque</option>
              {Object.values(pieces ?? {}).map((p) => (
                <option key={p.kind} value={p.kind}>
                  {KIND_LABEL[p.kind]} · {p.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        {value.styles.includes("couple") && !scene.partner && (
          <p>O laço aparece quando você tem um casal confirmado.</p>
        )}
        <div className="flex flex-wrap gap-2">
          <button disabled={!draft} onClick={() => save.mutate(value)}>
            Salvar presença
          </button>
          <button
            onClick={() => {
              scene.preview(null);
              setDraft(null);
              save.reset();
            }}
          >
            Cancelar
          </button>
          <button onClick={() => update({ ...defaults, styles: ["quiet"] })}>
            Desativar extras
          </button>
          {scene.monarch && (
            <button
              onClick={() => {
                const v = {
                  ...value,
                  palette: "violet" as const,
                  styles: [...new Set([...standard, ...value.styles.filter((s) => s !== "quiet")])],
                  melody: "umbra" as const,
                };
                setDraft(v);
                scene.preview(v);
              }}
            >
              Usar conjunto completo
            </button>
          )}
        </div>
        <p role="status">
          {save.isError
            ? "Não foi possível salvar. Tente novamente."
            : save.isSuccess
              ? "Presença salva."
              : null}
        </p>
      </fieldset>
    </details>
  );
}

function Dragon({ monarch = false }) {
  if (monarch)
    return <img className="pr-dragon" alt="" src="/collections/supreme/umbra-dragon.webp" />;
  return (
    <svg
      aria-hidden
      viewBox="0 0 230 126"
      className="pr-dragon"
      fill="#090614"
      stroke="var(--pr)"
      strokeWidth="1.4"
    >
      <path className="pr-wing" d="M135 76Q156 22 95 3Q111 22 83 48Q114 35 135 76Z" />
      <path d="M9 111Q41 73 81 83T141 59L130 42L164 57L193 35L184 52L219 60L209 70L182 67Q156 105 110 94T9 111Z" />
      <path
        className="pr-wing"
        d="M133 84L83 22L13 3L57 32L21 29Q55 38 51 62Q85 47 86 74Q111 63 133 84Z"
      />
      <path d="M130 83L83 31L51 61M83 31L86 73M177 58l14-1-7 5Z" fill="none" />
      <path stroke="white" d="M183 57l9 1" />
    </svg>
  );
}
export function Knight({ monarch = false }) {
  if (monarch) return <img className="pr-king" alt="" src="/collections/supreme/umbra-king.webp" />;
  return (
    <svg viewBox="0 0 130 165" fill="#100b22" stroke="currentColor" strokeWidth="1.2" aria-hidden>
      <path className="pr-cloak" d="M55 66Q10 68 5 146L45 125L31 160L113 148L96 71Z" />
      <path d="M34 74L65 47L96 74L84 145L65 156L42 143Z" />
      {[1, -1].map((s) => (
        <g key={s} transform={"translate(65 0) scale(" + s + " 1)"}>
          <path d="M0 18L18 30L30 8L22 44L0 67Z M0 72L28 53L48 39L40 64L61 87L28 79Z" />
          <path fill="currentColor" d="M3 46L17 37L12 46Z M3 98L30 81L15 98L3 105Z" />
          <path className="pr-lock" d="M16 23Q37 33 20 59L37 48Q32 65 13 70L20 44Z" />
        </g>
      ))}
      <path fill="#ba8aff" d="M64 65L69 111L83 114L67 117L65 144L62 117L47 114L61 111Z" />
    </svg>
  );
}
export function PresenceSky({ scene: s }: { scene: Scene }) {
  return (
    <>
      {s.enabled("sky") && (
        <div className="pr-sky" aria-hidden>
          {Array.from({ length: 18 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 37) % 99) + "%",
                top: ((i * 53) % 96) + "%",
                animationDelay: -i * 0.63 + "s",
              }}
            />
          ))}
        </div>
      )}
      {s.monarch && s.enabled("sky") && (
        <div className="pr-flight">
          <Dragon monarch />
        </div>
      )}
      {s.partner && (
        <Link className="pr-pair" to="/perfil/$username" params={{ username: s.partner }}>
          <Heart size={16} /> @{s.partner}
        </Link>
      )}
    </>
  );
}
export function PresenceAvatar({ scene: s }: { scene: Scene }) {
  return (
    <>
      {s.enabled("crown") && <Crown className="pr-crown" aria-hidden />}
      {s.enabled("orbit") && (
        <span className="pr-orbit" aria-hidden>
          <Gem size={18} />
        </span>
      )}
      {s.partner && <Heart className="pr-heart" fill="currentColor" aria-hidden />}
    </>
  );
}
function Song({ song }: { song: keyof typeof songs }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, set] = useState(false);
  const [failed, fail] = useState(false);
  useEffect(() => {
    const el = audio.current;
    const pause = () => {
      if (document.hidden) el?.pause();
    };
    document.addEventListener("visibilitychange", pause);
    return () => {
      el?.pause();
      document.removeEventListener("visibilitychange", pause);
    };
  }, []);
  return (
    <>
      <audio
        ref={audio}
        preload="none"
        loop
        src={"/collections/supreme/" + song + ".mp3"}
        onPlay={() => set(true)}
        onPause={() => set(false)}
      />
      <button
        aria-pressed={playing}
        onClick={async () => {
          const el = audio.current;
          if (!el) return;
          fail(false);
          if (playing) el.pause();
          else {
            el.volume = 0.35;
            try {
              await el.play();
            } catch {
              fail(true);
            }
          }
        }}
      >
        <Music size={15} />
        {failed ? "Tentar novamente" : playing ? "Pausar" : "Tocar"} · {songs[song]}
      </button>
    </>
  );
}
export function PresenceExtras({
  scene: s,
  username,
  level,
  title,
  pieces,
  book,
}: {
  scene: Scene;
  username: string;
  level: number;
  title?: string | null;
  pieces: Pieces;
  book?: { title: string; slug: string } | undefined;
}) {
  const [open, set] = useState(false);
  const [pet, petAction] = useState(0);
  const { bindBurst, bindLight } = s;
  const item = pieces?.[s.choice.spotlight ?? ""];
  const track = s.choice.melody === "umbra" && !s.monarch ? "stars" : s.choice.melody;
  const frame = pieces?.["frame"];
  return (
    <>
      {s.moving && s.enabled("touch") && (
        <span ref={bindBurst} className="pr-burst" aria-hidden>
          {Array.from({ length: 8 }, (_, i) => (
            <i key={i}>✦</i>
          ))}
        </span>
      )}
      {s.moving && s.enabled("aura") && <span ref={bindLight} className="pr-light" aria-hidden />}
      <div className="pr-extras">
        {s.enabled("music") && <Song key={track} song={track} />}
        {s.enabled("card") && (
          <button aria-expanded={open} onClick={() => set(!open)}>
            <Swords size={16} />
            Cartão de leitor
          </button>
        )}
        {s.enabled("pet") && (
          <button
            className="pr-pet"
            aria-label="Brincar com o dragão"
            onClick={() => petAction((x) => x + 1)}
          >
            <Dragon key={pet} monarch={s.monarch} />
            {pet ? (pet % 2 ? "✦" : "✧") : ""}
          </button>
        )}
        {book && (
          <Link to="/obra/$slug" params={{ slug: book.slug }}>
            ♥ {book.title}
          </Link>
        )}
        {item && (
          <span>
            <Gem size={16} />
            {item.name} · {RARITY_LABEL[item.rarity]}
          </span>
        )}
      </div>
      {open && s.enabled("card") && (
        <article className="pr-id">
          <Knight />
          <small>
            {s.monarch ? "ETERNAL PRESENCE" : "ETERNAL READING"} · NV. {level}
          </small>
          <strong>@{username}</strong>
          {title}
          <p>{frame && frame.name + " · " + RARITY_LABEL[frame.rarity]}</p>
        </article>
      )}
    </>
  );
}
