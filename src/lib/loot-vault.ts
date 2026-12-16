import { brazilDay } from "@/lib/radar";

export const INVENTORY_PAGE_SIZE = 300;

// The grant function resets at midnight in Brasília. The count includes opened drops.
export function lootDayStart(now = new Date()) {
  return brazilDay(now) + "T00:00:00-03:00";
}

export function readingDrops(
  enabled: boolean,
  chance: number,
  limit: number,
  found: number,
  weight: number,
) {
  const available = enabled && chance > 0 && limit > 0 && weight > 0;
  const reached = available && found >= limit;
  return {
    available,
    reached,
    chance: available && !reached ? chance : 0,
    progress: limit > 0 ? Math.min(100, (found / limit) * 100) : 0,
  };
}

export function groupCrates<T extends { crate_type_id: string; source: string }>(items: T[]) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = item.crate_type_id + ":" + item.source;
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return Array.from(groups.values());
}

export function lootPercent(value: number) {
  if (value > 0 && value < 0.001) return "<0,001%";
  if (value < 100 && value > 99.999) return ">99,999%";
  return value.toLocaleString("pt-BR", { maximumFractionDigits: 3 }) + "%";
}
