export const weapons = {
  blade: ["Espada do Abismo", "#ab99ff", "Classe RPG"],
  daggers: ["Presas Gêmeas", "#69ede0", "20 capítulos"],
  book: ["Grimório Astral", "#99bfff", "50 capítulos"],
  katana: ["Lua Carmesim", "#ff828d", "100 capítulos"],
  scythe: ["Ceifa do Vazio", "#ef92ff", "200 capítulos"],
  lance: ["Lança do Cerco", "#ffcf72", "Contribua na semana em que sua guilda vencer o chefe"],
} as const;
export type Weapon = keyof typeof weapons;
export const crowns = {
  king: ["Rei da Eternal", "Capítulos"],
  shadow: ["Monarca das Sombras", "Capítulos entre 0h e 6h"],
  guild: ["Senhor das Guildas", "Pontos na guilda campeã"],
  emperor: ["Imperador da Leitura", "Obras distintas"],
  war: ["Deus da Guerra", "Dano de invasão"],
  immortal: ["O Primeiro Imortal", "Dias de leitura"],
} as const;
export const legacies = [
  "",
  "Estrela Nascente",
  "Arauto Celeste",
  "Soberano Astral",
  "Lenda do Éter",
  "Imortal Eterno",
];
export const secondClasses = {
  sentinel: "Sentinela",
  reaper: "Ceifador",
  oracle: "Oráculo Oculto",
};
export type Path2 = keyof typeof secondClasses;
