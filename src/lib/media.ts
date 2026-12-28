/**
 * Mídia do perfil: fotos (bucket "avatars") e banners GIF (bucket "profile-banners").
 * Os buckets são privados; exibimos por links assinados temporários.
 */
import { useQuery } from "@tanstack/react-query";

import { detectImageType } from "./chapter-images";
import { evolves, type Tuning } from "./frame-style";
import { domainFor } from "./supreme";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const GIF_MAX_BYTES = 8 * 1024 * 1024;

/** Some device file pickers omit MIME types; recover only supported extensions. */
export function normalizeMediaFile(file: File): File {
  const types: Record<string, string> = { gif: "image/gif", mp4: "video/mp4", webm: "video/webm", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", apng: "image/apng", webp: "image/webp" };
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const inferred = types[ext];
  return inferred && (!file.type || file.type === "application/octet-stream" || file.type === "video/x-matroska")
    ? new File([file], file.name, { type: inferred, lastModified: file.lastModified }) : file;
}

export function mediaUploadError(error: unknown): string {
  const detail = error && typeof error === "object" && "message" in error ? String(error.message) : "";
  if (/plan required|row-level security|permission denied/i.test(detail)) return "Envio não autorizado. Confira se sua assinatura está ativa e entre novamente na conta.";
  if (/size|too large|exceeded/i.test(detail)) return "Arquivo grande demais. GIF: até 8 MB; vídeo: até 10 MB.";
  if (/mime|content.?type/i.test(detail)) return "Formato recusado. Use GIF, MP4 ou WebM.";
  if (/fetch|network/i.test(detail)) return "Falha de conexão durante o envio. Tente novamente.";
  return detail ? `Não foi possível enviar: ${detail}` : "Não foi possível enviar o arquivo. Tente novamente.";
}

export type MediaBucket = "avatars" | "profile-banners" | "cosmetic-media" | "feed-media";

/** Link assinado (1h) com cache; null enquanto não houver caminho. */
export function useSignedUrl(bucket: MediaBucket, path: string | null | undefined) {
  return useQuery({
    queryKey: ["signed-url", bucket, path],
    enabled: !!path,
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      if (!path) return null;
      const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  }).data ?? null;
}

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };

export function validateAvatar(file: File, paid = false): string | null {
  if (file.type === "image/gif" && !paid) return "Fotos em GIF exigem Eternal ou Eternal Sunshine.";
  if (file.type !== "image/gif" && !AVATAR_TYPES.includes(file.type)) return "Use uma imagem JPG, PNG ou WEBP.";
  if (file.size > AVATAR_MAX_BYTES) return "A imagem deve ter no máximo 2 MB.";
  return null;
}

export const avatarStill = (path: string) => /[.]gif$/i.test(path) ? path + ".png" : path;

/** Decode only the first frame for the small static alternative. Keep the original GIF intact. */
export async function prepareAvatar(input: File, paid: boolean) {
  const file = normalizeMediaFile(input);
  const error = validateAvatar(file, paid);
  if (error) throw new Error(error);
  const header = await file.slice(0, 16).arrayBuffer();
  if (detectImageType(new Uint8Array(header), file.size) !== file.type) {
    throw new Error("A imagem não corresponde ao formato informado.");
  }
  if (file.type !== "image/gif") return { file, poster: null };
  const view = new DataView(header);
  if (view.getUint16(6, true) > 512 || view.getUint16(8, true) > 512) {
    throw new Error("Escolha um GIF de até 512 × 512 pixels.");
  }
  const invalid = new Error("Não foi possível abrir este GIF. Escolha outro arquivo.");
  const image = await createImageBitmap(file).catch(() => { throw invalid; });
  const canvas = document.createElement("canvas");
  try {
    const scale = Math.min(1, 256 / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw invalid;
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  } finally {
    image.close();
  }
  const poster = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(blob => blob ? resolve(blob) : reject(invalid), "image/png"));
  return { file, poster };
}

export function validateGif(file: File): string | null {
  if (file.type !== "image/gif") return "Envie um arquivo GIF.";
  if (file.size > GIF_MAX_BYTES) return "O GIF deve ter no máximo 8 MB.";
  return null;
}

/** Limites de vídeo para banners: MP4/WebM, até 10 MB, 15 s e 1920×1080. */
export const VIDEO_TYPES = ["video/mp4", "video/webm"];
export const VIDEO_MAX_BYTES = 10 * 1024 * 1024;
export const VIDEO_MAX_SECONDS = 15;
export const VIDEO_MAX_W = 1920;
export const VIDEO_MAX_H = 1080;
export const isVideoPath = (p: string | null | undefined) => !!p && /\.(mp4|webm)$/i.test(p);

/** Lê duração/resolução no navegador e recusa vídeos fora dos limites. */
export async function validateVideo(file: File, maxBytes = VIDEO_MAX_BYTES): Promise<string | null> {
  if (!VIDEO_TYPES.includes(file.type)) return "Envie um vídeo MP4 ou WebM.";
  if (file.size > maxBytes) return `O vídeo deve ter no máximo ${Math.round(maxBytes / 1048576)} MB.`;
  const { Input, BlobSource, ALL_FORMATS } = await import("mediabunny");
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track) return "Esse arquivo não contém vídeo. Use MP4 ou WebM.";
    const meta = { d: await input.computeDuration([track]), w: track.displayWidth, h: track.displayHeight };
    if (!isFinite(meta.d) || meta.d > VIDEO_MAX_SECONDS + 0.5) return `O vídeo deve ter no máximo ${VIDEO_MAX_SECONDS} segundos.`;
    const long = Math.max(meta.w, meta.h), short = Math.min(meta.w, meta.h);
    if (long > VIDEO_MAX_W || short > VIDEO_MAX_H) return "Resolução máxima: 1920×1080.";
    return null;
  } catch {
    return "Não foi possível ler esse vídeo. Tente outro arquivo.";
  } finally {
    input.dispose();
  }
}

function avatarFiles(path: string) {
  const original = path.replace(/[.]gif[.]png$/i, ".gif");
  return /[.]gif$/i.test(original) ? [original, avatarStill(original)] : [path];
}

/** Only retire the previous photo after both images and the profile change are saved. */
export async function uploadAvatar(userId: string, file: File, oldPath: string | null, poster?: Blob | null) {
  const path = `${userId}/${Date.now()}.${EXT[file.type]}`;
  const bucket = supabase.storage.from("avatars");
  const uploaded: string[] = [];
  async function send(name: string, blob: Blob) {
    const { error } = await bucket.upload(name, blob, { contentType: blob.type });
    if (error) throw error;
    uploaded.push(name);
  }
  try {
    if (file.type === "image/gif") {
      if (!poster) throw new Error("Prévia ausente.");
      await send(avatarStill(path), poster);
    }
    await send(path, file);
    const { error } = await supabase.from("profiles").update({ avatar_path: path }).eq("id", userId).select("id").single();
    if (error) throw error;
  } catch (error) {
    if (uploaded.length) await bucket.remove(uploaded);
    throw error;
  }
  if (oldPath) await bucket.remove(avatarFiles(oldPath));
  return path;
}

export async function removeAvatar(userId: string, oldPath: string | null) {
  const { error } = await supabase.from("profiles").update({ avatar_path: null }).eq("id", userId);
  if (error) throw error;
  if (oldPath) await supabase.storage.from("avatars").remove(avatarFiles(oldPath));
}

/** Envia o GIF (o banco recusa quem não é assinante) e já equipa. */
export async function uploadGifBanner(userId: string, file: File, oldPath: string | null) {
  file = normalizeMediaFile(file);
  const validation = file.type.startsWith("video/") ? await validateVideo(file) : validateGif(file);
  if (validation) throw new Error(validation);
  const ext = file.type === "video/mp4" ? "mp4" : file.type === "video/webm" ? "webm" : "gif";
  const path = `${userId}/${Date.now()}.${ext}`;
  const up = await supabase.storage.from("profile-banners").upload(path, file, { contentType: file.type });
  if (up.error) throw up.error;
  const { error } = await supabase.rpc("set_gif_banner", { p_path: path, p_equipped: true });
  if (error) {
    await supabase.storage.from("profile-banners").remove([path]);
    throw error;
  }
  if (oldPath) await supabase.storage.from("profile-banners").remove([oldPath]);
}

/** Itens equipados de um usuário, agrupados por tipo. */
export interface EquippedItem {
  collection_slug?: string | null;
  stage?: number;
  frame_tuning?: Tuning | null;
  edition_no?: number | null;
  edition_size?: number | null;
  id: string;
  slug: string;
  name: string;
  kind: string;
  preview: string;
  rarity: string;
  animation: string;
  frame_category: string | null;
  media_url: string | null;
  media_path: string | null;
  media_type: string;
  effect: import("@/lib/cosmetics").CosmeticEffect | null;
}
export function useEquipped(userId: string | undefined) {
  return useQuery({
    queryKey: ["equipped", userId],
    staleTime: 20_000,
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_cosmetics")
        .select("*,cosmetic:cosmetics(*)")
        .eq("user_id", userId ?? "")
        .eq("equipped", true);
      if (error) throw error;
      const map: Record<string, EquippedItem> = {};
      for (const row of data ?? []) {
        const c = row.cosmetic as EquippedItem | null;
        if (!c) continue;
        if (c.kind === "frame") {
          const details = row as { frame_tuning?: Tuning | null; edition_no?: number | null };
          c.frame_tuning = details.frame_tuning ?? null;
          c.edition_no = details.edition_no ?? null;
          if (evolves(c.slug)) {
            const stage = await (supabase as SupabaseClient).rpc("equipped_frame_stage", {
              p_reader: userId,
            });
            if (!stage.error && Number.isInteger(stage.data)) c.stage = stage.data;
          }
        }
        map[c.kind] = c;
      }
      return map;
    },
  });
}

export function useDomain(userId?: string) {
  const { data } = useEquipped(userId);
  const slug = data?.["theme"]?.slug;
  return slug === "first-dawn-theme" ? "dawn" : domainFor(slug, "theme");
}
