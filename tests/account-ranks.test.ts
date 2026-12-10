import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

import { ACCOUNT_RANKS, getAccountRank, getAccountRankProgress, getNextAccountRank } from "../src/lib/account-ranks";
import { xpForLevel } from "../src/lib/types";

test("classes da conta respeitam os marcos de nível definidos", () => {
  expect(ACCOUNT_RANKS.map((rank) => [rank.name, rank.levelMin])).toEqual([
    ["Bronze", 1],
    ["Prata", 10],
    ["Ouro", 20],
    ["Platina", 35],
    ["Diamante", 50],
    ["Lendário", 65],
    ["Monarca", 80],
    ["Deus", 100],
  ]);
});

test("a classe muda exatamente no nível mínimo de cada faixa", () => {
  expect(getAccountRank(1).key).toBe("bronze");
  expect(getAccountRank(9).key).toBe("bronze");
  expect(getAccountRank(10).key).toBe("prata");
  expect(getAccountRank(20).key).toBe("ouro");
  expect(getAccountRank(35).key).toBe("platina");
  expect(getAccountRank(50).key).toBe("diamante");
  expect(getAccountRank(65).key).toBe("lendario");
  expect(getAccountRank(80).key).toBe("monarca");
  expect(getAccountRank(100).key).toBe("deus");
  expect(getAccountRank(0).key).toBe("bronze");
});

test("o progresso até a próxima classe usa a curva de XP atual", () => {
  const current = getAccountRankProgress(xpForLevel(10), 10);
  expect(current.rank.key).toBe("prata");
  expect(current.nextRank?.key).toBe("ouro");
  expect(current.progress).toBe(0);
  expect(current.xpToNext).toBe(xpForLevel(20) - xpForLevel(10));

  const mid = getAccountRankProgress(xpForLevel(15), 15);
  expect(mid.progress).toBeGreaterThan(0);
  expect(mid.progress).toBeLessThan(100);
  expect(mid.xpToNext).toBe(xpForLevel(20) - xpForLevel(15));
});

test("a classe Deus é o último marco e não mostra uma classe seguinte", () => {
  expect(getNextAccountRank(100)).toBeNull();
  expect(getAccountRankProgress(xpForLevel(100), 100)).toMatchObject({
    rank: { key: "deus" },
    nextRank: null,
    progress: 100,
    xpToNext: 0,
  });
});

test("o perfil apresenta o brasão atual e a escada completa de classes", () => {
  const profile = readFileSync("src/routes/_authenticated/perfil.$username.tsx", "utf8");
  const emblem = readFileSync("src/components/AccountRankEmblem.tsx", "utf8");
  expect(profile).toContain("AccountRankEmblem");
  expect(profile).toContain("ACCOUNT_RANKS.map");
  expect(profile).toContain("getAccountRankProgress");
  expect(emblem).toContain("RANK_ICONS");
  expect(emblem).toContain("monarca");
  expect(emblem).toContain("deus");
});
