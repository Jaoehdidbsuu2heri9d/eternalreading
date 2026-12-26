import { design, symbols, type Insignia } from "./identity";
import { FactionEmblem } from "../FactionEmblem";
import { GuildMark } from "./GuildTag";
const colors = {
  "#FBBF24": "Ouro",
  "#C4B5FD": "Lilás",
  "#67E8F9": "Ciano",
  "#FB7185": "Rosa",
  "#6EE7B7": "Jade",
  "#93C5FD": "Azul",
};
const choices = {
  shape: ["Formato", { shield: "Escudo", diamond: "Losango", circle: "Selo", hex: "Hexágono" }],
  font: ["Letra da sigla", { modern: "Moderna", royal: "Real", mono: "Digital" }],
  finish: ["Acabamento da sigla", { glass: "Vidro", foil: "Metal", ink: "Tinta" }],
  pattern: [
    "Estampa do estandarte",
    { plain: "Lisa", stars: "Estrelas", rays: "Raios", weave: "Trama" },
  ],
} as const;
const presets = {
  Imperial: {
    icon: "crown",
    shape: "shield",
    color: "#FBBF24",
    secondary: "#da355f",
    font: "royal",
    finish: "foil",
    pattern: "rays",
  },
  Astral: {
    icon: "moon",
    shape: "diamond",
    color: "#C4B5FD",
    secondary: "#4866ff",
    font: "modern",
    finish: "glass",
    pattern: "stars",
  },
  Selvagem: {
    icon: "paw",
    shape: "hex",
    color: "#6EE7B7",
    secondary: "#027a79",
    font: "mono",
    finish: "ink",
    pattern: "weave",
  },
};
const option =
  "min-h-10 rounded-lg border border-border px-2 text-xs font-semibold transition-colors hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary/20";
type Look = ReturnType<typeof design>;
export function GuildDesigner({
  look,
  update,
  name,
  tag,
  faction,
}: {
  look: Look;
  update: (value: Look) => void;
  name: string;
  tag: string;
  faction: (Insignia & { banner?: string }) | undefined;
}) {
  const preview = {
    ...faction,
    guild_tag: tag || "LUA",
    accent_color: look.color,
    emblem: look.icon,
    guild_style: look,
  };
  return (
    <>
      <div
        className="guild-banner sticky -top-5 z-10 flex items-center gap-3 rounded-xl border border-white/20 p-3 shadow-lg"
        data-banner={faction?.banner}
        data-weave={look.pattern}
      >
        <FactionEmblem faction={preview} className="size-16 sm:size-20" />
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-widest text-white/70">Ateliê de guildas</p>
          <strong className="block truncate text-base">{name || "Orvalho Lunar"}</strong>
          <GuildMark faction={preview} />
        </div>
      </div>
      <fieldset>
        <legend className="mb-2">Estilos prontos</legend>
        <div className="grid grid-cols-3 gap-1">
          {Object.entries(presets).map(([label, preset]) => (
            <button
              key={label}
              type="button"
              className={option + " flex flex-col items-center gap-1 py-2"}
              onClick={() => update(preset)}
            >
              <FactionEmblem
                faction={{ emblem: preset.icon, accent_color: preset.color, guild_style: preset }}
                className="size-8"
              />
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2">Símbolo do brasão</legend>
        <div className="grid grid-cols-6 gap-1">
          {Object.entries(symbols).map(([icon, [label, Icon]]) => (
            <button
              key={icon}
              className={option + " grid place-items-center"}
              type="button"
              title={label}
              aria-label={label}
              aria-pressed={look.icon === icon}
              onClick={() => update({ ...look, icon })}
            >
              <Icon size={20} />
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Cor da sigla</legend>
        <div className="grid grid-cols-6">
          {Object.entries(colors).map(([color, label]) => (
            <button
              key={color}
              type="button"
              aria-pressed={look.color === color}
              aria-label={label}
              title={label}
              className="grid h-11 place-items-center"
              onClick={() => update({ ...look, color })}
            >
              <span
                className={
                  "size-6 rounded-full " +
                  (look.color === color ? "ring-2 ring-white ring-offset-2 ring-offset-card" : "")
                }
                style={{ backgroundColor: color }}
              />
            </button>
          ))}
        </div>
        <label className="flex items-center justify-between gap-2">
          Cor de detalhe
          <input
            type="color"
            className="h-10 w-20 cursor-pointer bg-transparent"
            value={look.secondary}
            onChange={(e) => update({ ...look, secondary: e.target.value })}
          />
        </label>
      </fieldset>
      {(Object.keys(choices) as (keyof typeof choices)[]).map((key) => {
        const [title, values] = choices[key];
        return (
          <fieldset key={key}>
            <legend className="mb-2">{title}</legend>
            <div className="flex flex-wrap gap-1">
              {Object.entries(values).map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  className={option + " grow"}
                  aria-pressed={look[key] === value}
                  onClick={() => update({ ...look, [key]: value })}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
        );
      })}
    </>
  );
}
