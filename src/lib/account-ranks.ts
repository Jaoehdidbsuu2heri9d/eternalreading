import { xpForLevel } from "@/lib/types";

/**
 * Classes públicas da conta, calculadas pelo nível de leitura já existente.
 * Não dependem de assinatura, compra de cosméticos ou ação manual.
 */
export const ACCOUNT_RANKS = [
  { key: "bronze", name: "Bronze", levelMin: 1, color: "#CD7F32", description: "O primeiro despertar. Toda lenda começa com um passo." },
  { key: "prata", name: "Prata", levelMin: 10, color: "#C7D3E0", description: "Sua disciplina começa a ganhar forma e reconhecimento." },
  { key: "ouro", name: "Ouro", levelMin: 20, color: "#F4C65E", description: "Uma presença de destaque entre os leitores da Eternal." },
  { key: "platina", name: "Platina", levelMin: 35, color: "#79D7E8", description: "Sua aura já ultrapassou o patamar dos leitores comuns." },
  { key: "diamante", name: "Diamante", levelMin: 50, color: "#60A5FA", description: "Uma classe rara, conquistada com constância e dedicação." },
  { key: "lendario", name: "Lendário", levelMin: 65, color: "#B78BFA", description: "Seu nome começa a ganhar peso dentro da comunidade." },
  { key: "monarca", name: "Monarca", levelMin: 80, color: "#E879F9", description: "Uma autoridade entre leitores de alto nível." },
  { key: "deus", name: "Deus", levelMin: 100, color: "#F9A8D4", description: "O ápice da ascensão. Uma classe reservada aos níveis máximos." },
] as const;

export type AccountRank = (typeof ACCOUNT_RANKS)[number];

function normalizedLevel(level: number): number {
  return Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1;
}

export function getAccountRank(level: number): AccountRank {
  const currentLevel = normalizedLevel(level);
  return [...ACCOUNT_RANKS].reverse().find((rank) => currentLevel >= rank.levelMin) ?? ACCOUNT_RANKS[0];
}

export function getNextAccountRank(level: number): AccountRank | null {
  const currentLevel = normalizedLevel(level);
  return ACCOUNT_RANKS.find((rank) => rank.levelMin > currentLevel) ?? null;
}

/** Progresso até a próxima classe usando a mesma curva de XP do nível atual. */
export function getAccountRankProgress(xp: number, level: number) {
  const rank = getAccountRank(level);
  const nextRank = getNextAccountRank(level);
  const currentXp = Math.max(xpForLevel(rank.levelMin), Number.isFinite(xp) ? xp : 0);

  if (!nextRank) {
    return { rank, nextRank: null, progress: 100, xpToNext: 0 };
  }

  const targetXp = xpForLevel(nextRank.levelMin);
  const progress = Math.min(100, Math.max(0, ((currentXp - xpForLevel(rank.levelMin)) / (targetXp - xpForLevel(rank.levelMin))) * 100));

  return {
    rank,
    nextRank,
    progress,
    xpToNext: Math.max(0, targetXp - currentXp),
  };
}
