import { eternalSupabase } from "@/lib/eternal-database";
export const roman = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
export const powers = {
  observe: "Observar",
  message: "Mensagem",
  xp: "Patrocinar XP",
  coins: "Patrocinar EC",
  skill: "Habilidade EX",
  contract: "Contrato",
  appoint: "Nomear Asa",
  remove: "Retirar assento",
  bless: "Bênção mundial",
  summon: "Invocar anomalia",
};
export type Power = keyof typeof powers;
export const skills = [
  "",
  "Fragmento da Criação · +4 de poder",
  "Escrita Celestial · +9 a cada 3 leituras da V4",
  "Olho do Infinito · +6 durante caçadas pessoais",
];
export type Letter = {
  id: string;
  kind: Power;
  amount: number;
  body: string;
  issued: string;
  claimed: string | null;
  deadline?: string;
  progress?: number;
};
type Target = { id: string; name: string };
type Circle = {
  master: boolean;
  target: Target | null;
  seats: (Target & { mine: boolean; seat: number })[] | null;
  blessing: string | null;
  skills: number[] | null;
  inbox: Letter[] | null;
  recent:
    (Pick<Letter, "kind" | "issued" | "amount" | "claimed"> & { name: string | null })[] | null;
};
export type Action = {
  op: Power | "hub" | "search" | "claim";
  payload?: Record<string, string | number>;
};
export async function creator({ op, payload = {} }: Action) {
  const { data, error } = await eternalSupabase.rpc("creator_hub", { op, payload });
  if (error || !data)
    throw new Error(
      error?.code === "P0001" ? error.message : "Não foi possível confirmar. Atualize o painel.",
    );
  return data as unknown as Circle;
}
export function describe({ kind, amount }: Letter) {
  switch (kind) {
    case "observe":
      return "Todas as constelações silenciaram. Aquele que Escreveu a Eternidade está observando você.";
    case "xp":
    case "coins":
      return "Patrocínio · " + amount + (kind === "xp" ? " XP" : " EC");
    case "skill":
      return "Habilidade EX · " + skills[amount];
    case "contract":
      return "Leia " + amount + " novos capítulos em sete dias e receba " + amount * 5 + " XP.";
    case "appoint":
      return "Você se tornou a Asa " + roman[amount - 1] + " do Criador.";
    case "remove":
      return "Seu ciclo como Asa do Criador chegou ao fim.";
    default:
      return "Uma mensagem atravessou o firmamento.";
  }
}
