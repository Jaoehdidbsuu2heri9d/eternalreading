export const rarities = [
  "",
  "Comum",
  "Incomum",
  "Rara",
  "Épica",
  "Lendária",
  "Mítica",
  "Secreta",
  "Transcendente",
  "Divina",
  "Singularidade",
  "Desconhecida",
];
export const tones = [
  "",
  "#c6d6ed",
  "#70efbe",
  "#81ccff",
  "#c99fff",
  "#ffcf74",
  "#ff8a99",
  "#fbadff",
  "#bf9aff",
  "#ffed98",
  "#ff70c5",
  "#7fffe0",
];

export const omens = {
  watcher: [
    "Uma entidade está observando você",
    "Um deus de fora da Eternal abriu os olhos. A resposta está no próximo capítulo.",
  ],
  intrusion: [
    "O Sistema foi invadido",
    "Um escriba atravessou a fenda. Há uma página nova no registro de classes.",
  ],
  footsteps: [
    "Passos entre as páginas",
    "Alguém acompanha sua leitura, sempre uma linha à frente. Tente alcançar a sombra.",
  ],
  silence: [
    "Os deuses se calaram",
    "Até os tronos do alto perderam a voz. Você ainda consegue ouvir o chamado?",
  ],
  eclipse: [
    "O sol escureceu",
    "A última sentinela deixou o posto. O eclipse procura um novo guardião.",
  ],
  debt: [
    "Uma dívida foi cobrada",
    "As almas que você encontrou pelo caminho voltaram para cumprir uma promessa.",
  ],
  vow: [
    "Uma estrela fez um pedido",
    "A luz de uma estrela morta chegou à Eternal. Ela quer que você carregue sua chama.",
  ],
  interference: [
    "O registro foi alterado",
    "Alguém apagou o nome do soberano. O trono vazio reconheceu sua presença.",
  ],
  origin: [
    "A última página desapareceu",
    "O fim se dobrou sobre o começo. Por um instante, o contador marcou zero.",
  ],
} as const;
export type Omen = keyof typeof omens;

export const attributes = ["Força", "Agilidade", "Resistência", "Inteligência", "Percepção", "Sorte"];
export type Interference = {
  title: string;
  story: string;
  sky: number;
  deity: string;
  constellation: string;
  stat: number;
  boost: number;
  chapters: number;
  gate: "obra" | "obras" | "dias" | "destino" | "estagio" | "familiares";
  required: number;
  total: number;
};
export function secretCondition({ chapters, gate, required: n }: Interference) {
  const extra = {
    obra: n === 1 ? "" : n + " nesta obra",
    obras: n + " obras",
    dias: n + " dias de leitura",
    destino: n === 1 ? "1 decisão" : n + " decisões",
    estagio: "estágio " + n,
    familiares: n === 1 ? "1 familiar" : n + " familiares",
  }[gate];
  return chapters + " capítulos" + (extra ? " · " + extra : "");
}
