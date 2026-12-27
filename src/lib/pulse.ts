import { eternalSupabase } from "./eternal-database";
import type { Json } from "@/integrations/supabase/types";
export const kinds = {
  news: "Notícia",
  update: "Atualização",
  fix: "Correção",
  preview: "Prévia",
  collection: "Coleção",
  event: "Evento",
  gift: "Presente",
  maintenance: "Manutenção",
  status: "Status",
  poll: "Enquete",
  secret: "Missão secreta",
  live: "Transmissão",
  code: "Código",
};
export const categories = {
  reading: "Capítulos",
  social: "Amizades e mensagens",
  gift: "Recompensas",
  guild: "Guildas",
  system: "Sistema",
  news: "Notícias",
  event: "Eventos",
  live: "Transmissões",
  collection: "Coleções",
  maintenance: "Manutenção",
  status: "Status",
};
export type Notice = {
  id: string;
  title: string;
  body: string | null;
  link: string | null;
  read: boolean;
  created_at: string;
  category: keyof typeof categories;
  campaign: string | null;
  image?: string | null;
};
export type Inbox = {
  items: Notice[];
  unread: number;
  popup: string | null;
  muted: string[];
  from: number | null;
  to: number | null;
  sound: boolean;
  quiet: boolean;
};
export type Post = {
  id: string;
  kind: keyof typeof kinds;
  title: string;
  body: string;
  image: string | null;
  link: string | null;
  label: string | null;
  event_at: string | null;
  starts: string;
  ends: string;
  coins: number;
  quantity: number;
  goal: number;
  options: string[] | null;
  cosmetic: string | null;
  crate: string | null;
  seen: boolean;
  claimed: string | null;
  reaction: string | null;
  vote: number | null;
  progress: number;
  reactions: number;
  totals: number[];
};
export const reward = (p: Post) => !!(p.coins || p.crate || p.cosmetic);
export const active = (p: Post) => Date.parse(p.ends) > Date.now();
export const stamp = (s: string) =>
  new Date(s).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
export async function pulse<T = boolean>(op: string, args: Json = {}): Promise<T> {
  const { data, error } = await eternalSupabase.rpc("eternal_pulse", { op, args });
  if (error)
    throw new Error(
      ["PGRST202", "42883"].includes(error.code)
        ? "Eternal Pulse aguarda a migração 0088."
        : error.code === "P0001"
          ? error.message
          : "Não foi possível concluir a operação. Confira os dados e tente novamente.",
    );
  return data as T;
}
export function groups(items: Notice[]) {
  const rows = new Map<string, Notice[]>();
  for (const n of items) {
    const key = n.category === "reading" && n.link ? n.link : n.id;
    const row = rows.get(key) ?? [];
    row.push(n);
    rows.set(key, row);
  }
  return [...rows.values()];
}
export function safeLink(link: string | null) {
  if (
    !link ||
    !/^\/[a-z0-9_-]/i.test(link) ||
    link.includes("\\") ||
    Array.from(link).some((c) => c.charCodeAt(0) < 32)
  )
    return "/pulse";
  return link;
}
export function chime() {
  try {
    const context = new AudioContext();
    const osc = context.createOscillator(),
      gain = context.createGain();
    osc.frequency.value = 820;
    gain.gain.value = 0.035;
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.23);
    osc.connect(gain).connect(context.destination);
    osc.onended = () => void context.close();
    osc.start();
    osc.stop(context.currentTime + 0.24);
  } catch {
    /* optional audio */
  }
}
