import { eternalSupabase } from "@/lib/eternal-database";
export const roman = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
export const powers = {
  grace: "Bênção pessoal",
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
export const graces = [
  "",
  "Sol Invicto · +12 por golpe",
  "Trindade · +45 a cada 3 golpes",
  "Olhar Celeste · +7 ou +35 em crítico",
];
export const answers = [
  "Pedido recusado",
  "Espada do Criador · +24 por golpe",
  "Juízo Final · +90 a cada 3 golpes",
  "Olho da Criação · +14 ou +70 em crítico",
];
export const skills = [
  "",
  "Fragmento da Criação · +4 de poder",
  "Escrita Celestial · +9 a cada 3 leituras da V4",
  "Olho do Infinito · +6 durante caçadas pessoais",
  "Quinta Estrela · +20 a cada 5 leituras da V4",
  "Destino Escrito · +2 de poder ou +8 com destino cumprido",
  "Pacto de Luz · +3 e +1 por contrato da V4, até +9",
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
  prayers?:
    { event: number; boss: string; id: string; name: string; answer: number | null }[] | null;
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
  op: Power | "pray" | "answer" | "hub" | "search" | "claim";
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
export type Intervention = Pick<Letter, "kind" | "amount" | "body" | "deadline" | "progress">;
export function describe({ kind, amount }: Intervention) {
  switch (kind) {
    case "observe":
      return "As doze Asas silenciaram. O Deus Eterno está observando você.";
    case "xp":
    case "coins":
      return "Patrocínio · " + amount + (kind === "xp" ? " XP" : " EC");
    case "grace":
      return "Bênção pessoal · " + graces[amount] + " durante uma hora a partir do envio.";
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
