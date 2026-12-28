import { z } from "zod";

export const RADAR_ZONE = "America/Sao_Paulo";
export const RADAR_PAGE_SIZE = 40;
const workSchema = z.object({ manga_id: z.string().uuid(), slug: z.string(), title: z.string(), cover_url: z.string().nullable() });
export const radarSchema = z.object({
  days: z.array(z.object({ day: z.string(), released: z.number().int().nonnegative(), scheduled: z.number().int().nonnegative() })),
  releases: z.array(workSchema.extend({
    id: z.string().uuid(), number: z.number(), published_at: z.string(), release_day: z.string(),
    scheduled: z.boolean(), followed: z.boolean(), is_read: z.boolean(), return_after_gap: z.boolean(),
  })),
  total: z.number().int().nonnegative(),
  trending: z.array(workSchema.extend({ reads: z.number().int().nonnegative() })),
});
export type RadarSnapshot = z.infer<typeof radarSchema>;
export type RadarRelease = RadarSnapshot["releases"][number];

export function brazilDay(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: RADAR_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return part("year") + "-" + part("month") + "-" + part("day");
}
export function monthOf(day: string) { return day.slice(0, 7) + "-01"; }
function dayDate(day: string) { return new Date(day + "T12:00:00Z"); }
export function previousDay(day: string) {
  const date = dayDate(day);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}
export function shiftMonth(month: string, offset: number) {
  const date = dayDate(monthOf(month));
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date.toISOString().slice(0, 10);
}
export function monthCells(month: string): Array<string | null> {
  const first = dayDate(monthOf(month));
  const length = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const cells: Array<string | null> = Array.from({ length: first.getUTCDay() }, () => null);
  for (let day = 1; day <= length; day++) cells.push(month.slice(0, 7) + "-" + String(day).padStart(2, "0"));
  while (cells.length % 7) cells.push(null);
  return cells;
}
export function monthLabel(month: string) {
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(dayDate(month));
}
export function dayLabel(day: string) {
  return new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", weekday: "long", timeZone: "UTC" }).format(dayDate(day));
}
export function releaseTime(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: RADAR_ZONE, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}
export function radarMigrationMissing(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const code = "code" in error ? String(error.code) : "";
  const message = "message" in error ? String(error.message) : "";
  return ["PGRST202", "PGRST205", "42883", "42P01"].includes(code) && /radar_(snapshot|sync_notifications|watch_preferences)/i.test(message);
}
