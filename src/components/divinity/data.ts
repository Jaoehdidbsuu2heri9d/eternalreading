import { eternalSupabase } from "@/lib/eternal-database";

export const stages = ["Humano", "Desperto", "Ascendente", "Imortal", "Transcendente", "Divindade"];
export const limits = [0, 3, 15, 50, 150, 500];
export const colors = ["#a6c9ff", "#6be6da", "#c5a4ff", "#ffab94", "#ffda8d", "#fff2be"];
export const pets = [
  "",
  "Lobo lunar",
  "Fênix de âmbar",
  "Cavaleiro das sombras",
  "Dragão astral",
  "Espírito celeste",
];
export const thrones = ["", "Tempo", "Morte", "Criação", "Vazio", "Eternidade"];
export const gods = [
  ["Deus da Guerra", "3 capítulos", "Lança solar · +2 de dano", 5, "Lança do Primeiro Sol"],
  [
    "Monarca do Abismo",
    "12 capítulos e caminho sombrio, corrupção ou 35 leituras",
    "Fome do abismo · +5 com 30% de corrupção ou mais",
    10,
    "Cálice Negro",
  ],
  [
    "Deusa do Destino",
    "Leia em 2 dias ou escolha a Luz",
    "Fio da aurora · +3 sem corrupção",
    7,
    "Fio da Alvorada",
  ],
  [
    "Senhor das Mil Histórias",
    "Leia 3 obras diferentes",
    "Tinta viva · +1 de dano",
    12,
    "Pena dos Séculos",
  ],
  [
    "Entidade Desconhecida",
    "50 capítulos e 3 decisões",
    "Palavra perdida · +4 de dano",
    20,
    "Nome Apagado",
  ],
] as const;
export const choices = [
  "Luz · −10% de corrupção · 1 fragmento",
  "Sombra · +20% de corrupção · 2 fragmentos",
  "Liberdade · 3 fragmentos",
];
export const stories = [
  [
    1,
    "Um anjo acorrentado oferece a última de suas penas.",
    "Libertar o anjo",
    "Absorver a pena",
    "Deixar a chave ao seu alcance",
  ],
  [
    8,
    "A cidade dos espelhos vai cair antes do amanhecer.",
    "Proteger os portões",
    "Tomar o trono",
    "Abrir uma rota de fuga",
  ],
  [
    20,
    "Seu reflexo pede para carregar o peso de suas memórias.",
    "Dividir a dor",
    "Aprisionar o reflexo",
    "Partir o espelho",
  ],
  [
    45,
    "Uma estrela ferida cai na biblioteca dos deuses.",
    "Devolvê-la ao céu",
    "Beber sua chama",
    "Esconder a estrela",
  ],
  [
    80,
    "A página final revela o nome de quem escreveu seu destino.",
    "Perdoar o autor",
    "Roubar sua autoridade",
    "Escrever seu próprio fim",
  ],
] as const;
export const bosses = ["", "Olho do Exílio", "Serafim Oco", "Sol Negro"];
export const ranks = ["", "E", "B", "S", "SS", "?"];
export type Siege = { live: boolean; boss: number; hp: number; mine: number; claimed: boolean };
export type Portal = {
  tier: number;
  progress: number;
  mine: number;
  claimed: boolean;
  goal: number;
  reward: number;
};
export type Encounter = {
  kind: "choose" | "pledge" | "ascend" | "mission" | "pet" | "authority";
  id: number;
  total: number;
  stage: number;
  chance: number;
  guaranteed: boolean;
};
export type Signal = {
  living?: { artifact?: import("../living/api").Artifact; creator?: import("../creator/powers").Letter; coronation?: string; notes: string[]; voice: string | null; damage: number | null; hp: number };
  encounter?: Encounter;
  secret?: import("../ReadingDropDialog").ReadingDrop;
  choice: boolean;
  story: number;
  contract: boolean;
  damage: number;
  sealed: boolean;
  ready: boolean;
};
export type Soul = {
  visions?: string[];
  throne_offer?: number | null;
  misses?: number;
  total: number;
  stage: number;
  patron: number;
  declined: number[];
  pledged: number;
  mastered: boolean;
  choices: number[];
  affinity: number;
  taint: number;
  forbidden: boolean;
  cleanse: number | null;
  shards: number;
  pets: number[];
  companion: number;
  bond: number[];
  offers: boolean[];
  bonus: number;
  territories: {
    name: string;
    winner: string | null;
    score: number;
    mine: number;
    held: boolean;
  }[];
  guild: string | null;
  authority: Record<number, { name: string; mine: boolean }>;
  history: { label: string; moment: string }[];
  legacy: {
    first: string | null;
    bosses: string[] | null;
    arts: string[] | null;
    relics: string[] | null;
  };
  portals: { title: string; slug: string; id: string; tier: number }[];
  invasion: Siege;
  reset: string;
};
export async function divine<T>(op: string, n = 0, work?: string, signal?: AbortSignal) {
  const query = eternalSupabase.rpc("divine_system", {
    op,
    n,
    ...(work ? { work } : {}),
  });
  const { data, error } = await (signal ? query.abortSignal(signal) : query);
  if (error) throw error;
  if (!data || Array.isArray(data) || typeof data !== "object") throw Error("Sistema indisponível");
  return data as unknown as T;
}
