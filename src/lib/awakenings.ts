import { BookOpen, Compass, Swords, Eye, Flame, Crown } from "lucide-react";

export const paths = [
  {
    code: "primeiro-capitulo",
    goal: 1,
    name: "Portador da Centelha",
    rank: "E",
    rarity: "Comum",
    tone: "#81eaff",
    Icon: BookOpen,
    line: "A primeira página se abriu. O Sistema reconheceu sua presença.",
  },
  {
    code: "leitor-curioso",
    goal: 10,
    name: "Batedor do Véu",
    rank: "D",
    rarity: "Incomum",
    tone: "#5ff9c4",
    Icon: Compass,
    line: "Você encontrou a passagem entre os mundos.",
  },
  {
    code: "leitor-frequente",
    goal: 50,
    name: "Lâmina das Crônicas",
    rank: "C",
    rarity: "Rara",
    tone: "#80baff",
    Icon: Swords,
    line: "Cada página afiou sua lâmina. O selo se partiu.",
  },
  {
    code: "leitor-incansavel",
    goal: 100,
    name: "Vidente do Abismo",
    rank: "B",
    rarity: "Épica",
    tone: "#cb9eff",
    Icon: Eye,
    line: "Você olhou além do enredo. O abismo abriu os olhos.",
  },
  {
    code: "mestre-da-leitura",
    goal: 500,
    name: "Guardião da Chama Eterna",
    rank: "A",
    rarity: "Lendária",
    tone: "#ffcb71",
    Icon: Flame,
    line: "Quinhentos capítulos do destino ardem na sua memória.",
  },
  {
    code: "lenda-da-leitura",
    goal: 1000,
    name: "Monarca das Mil Histórias",
    rank: "S",
    rarity: "Mítica",
    tone: "#edabff",
    Icon: Crown,
    line: "Você ultrapassou os limites de um leitor comum. O trono agora é seu.",
  },
];
export function awakening(code: string) {
  return paths.find((p) => p.code === code);
}
