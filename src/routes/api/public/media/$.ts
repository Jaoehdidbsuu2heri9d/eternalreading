import type { SupabaseClient } from "@supabase/supabase-js";
import { GROUP_BYTES, GROUP_LIMIT } from "@/lib/catalog-images";
import { createFileRoute } from "@tanstack/react-router";
import { createHmac, timingSafeEqual } from "node:crypto";

import {
  CHAPTER_FORMATS,
  CHAPTER_PAGE_MAX_BYTES,
  CHAPTER_SIZE_HINT,
  detectImageType,
  IMAGE_EXTENSIONS,
  IMAGE_MAX_BYTES as MAX_BYTES,
} from "@/lib/chapter-images";

async function authorizeAdmin(request: Request) {
  const value = request.headers.get("authorization") ?? "";
  const token = value.startsWith("Bearer ") ? value.slice(7).trim() : "";
  if (!token) return { response: Response.json({ error: "unauthorized" }, { status: 401 }) };

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data.user) return { response: Response.json({ error: "unauthorized" }, { status: 401 }) };

  const [adminRole, ownerRole] = await Promise.all([
    supabaseAdmin.rpc("has_role", { _user_id: data.user.id, _role: "admin" }),
    supabaseAdmin.rpc("has_role", { _user_id: data.user.id, _role: "owner" }),
  ]);
  if (adminRole.error || ownerRole.error) {
    console.error("[R2 media] Role check failed");
    return { response: Response.json({ error: "permission_check_failed" }, { status: 500 }) };
  }
  if (!adminRole.data && !ownerRole.data) {
    return { response: Response.json({ error: "forbidden" }, { status: 403 }) };
  }
  return { user: data.user };
}

const SIGNATURE_TTL_SECONDS = 6 * 60 * 60;
const MEDIA_PREFIX = "/api/public/media/";

function mediaSigningSecret() {
  // Prefer a dedicated secret; the existing service-role key is a server-only fallback.
  return process.env["MEDIA_URL_SIGNING_SECRET"] || process.env["SUPABASE_SERVICE_ROLE_KEY"] || "";
}

function validMediaKey(key: string) {
  return key.length <= 512
    && /^(?:r2\/)?(?:(?:covers|banners)\/[a-z0-9_-]+\.(?:jpe?g|png|webp)|chapters\/[0-9a-f-]{36}\/[a-z0-9_-]+\.(?:jpe?g|png|webp|avif|gif|bmp))$/i.test(key)
    && !key.includes("..");
}

function mediaSignature(key: string, expires: number) {
  const secret = mediaSigningSecret();
  if (!secret) throw new Error("media_signing_not_configured");
  return createHmac("sha256", secret).update(`${key}\n${expires}`).digest("hex");
}

function verifyMediaSignature(key: string, expiresValue: string | null, signature: string | null) {
  if (!validMediaKey(key) || !expiresValue || !signature || !/^\d{10}$/.test(expiresValue) || !/^[a-f0-9]{64}$/i.test(signature)) {
    return false;
  }
  const expires = Number(expiresValue);
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(expires) || expires < now || expires > now + SIGNATURE_TTL_SECONDS + 60) return false;
  try {
    const expected = Buffer.from(mediaSignature(key, expires), "hex");
    const supplied = Buffer.from(signature, "hex");
    return expected.length === supplied.length && timingSafeEqual(expected, supplied);
  } catch {
    return false;
  }
}

async function authorizeMember(request: Request) {
  const value = request.headers.get("authorization") ?? "";
  const token = value.startsWith("Bearer ") ? value.slice(7).trim() : "";
  if (!token) return { response: Response.json({ error: "unauthorized" }, { status: 401 }) };

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data.user) return { response: Response.json({ error: "unauthorized" }, { status: 401 }) };
  const { data: profile, error: profileError } = await supabaseAdmin
    .from("profiles")
    .select("id")
    .eq("id", data.user.id)
    .maybeSingle();
  if (profileError) {
    console.error("[Media sign] Membership check failed");
    return { response: Response.json({ error: "permission_check_failed" }, { status: 500 }) };
  }
  if (!profile) return { response: Response.json({ error: "membership_required" }, { status: 403 }) };
  return { user: data.user };
}

/**
 * Serves catalog images and handles protected upload/status actions.
 * R2 credentials are read only on the server; the bucket remains private.
 */
export const Route = createFileRoute("/api/public/media/$")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const path = (params as { _splat?: string })._splat ?? "";

        if (path === "_usage") {
          const access = await authorizeAdmin(request);
          if ("response" in access) return access.response;
          const cursor = new URL(request.url).searchParams.get("cursor");
          if (cursor && cursor.length > 4096) return new Response(null, { status: 400 });
          try {
            const { measureBucket } = await import("@/lib/cloudflare-r2.server");
            return Response.json(await measureBucket(cursor), {
              headers: { "Cache-Control": "private, no-store" },
            });
          } catch {
            return Response.json({ error: "inventory_unavailable" }, { status: 503 });
          }
        }
        if (path === "_status") {
          const access = await authorizeAdmin(request);
          if ("response" in access) return access.response;
          const { getR2Config, probeR2Connection } = await import("@/lib/cloudflare-r2.server");
          const config = getR2Config();
          if (!config) {
            return Response.json({
              provider: "not-configured",
              configured: false,
              connected: false,
              bucket: null,
              requiredSecrets: [
                "CLOUDFLARE_ACCOUNT_ID",
                "CLOUDFLARE_R2_ACCESS_KEY_ID",
                "CLOUDFLARE_R2_SECRET_ACCESS_KEY",
                "CLOUDFLARE_R2_BUCKET",
              ],
            });
          }

          const probe = await probeR2Connection();
          return Response.json({
            provider: probe.connected ? "cloudflare-r2" : "cloudflare-r2-error",
            configured: probe.configured,
            connected: probe.connected,
            status: probe.status,
            bucket: config.bucket,
            requiredSecrets: [],
          });
        }

        if (!validMediaKey(path)) {
          return new Response("Not found", { status: 404 });
        }
        if (!verifyMediaSignature(path, new URL(request.url).searchParams.get("expires"), new URL(request.url).searchParams.get("signature"))) {
          return new Response("Assinatura de mídia inválida ou expirada.", {
            status: 403,
            headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
          });
        }

        // New R2 objects use the r2/ prefix. Legacy Supabase keys remain unchanged.
        try {
          const { getR2Object } = await import("@/lib/cloudflare-r2.server");
          const object = await getR2Object(path, request.signal);
          if (object) {
            return new Response(object.body, {
              headers: {
                "Content-Type": object.contentType,
                "Cache-Control": "private, max-age=300, must-revalidate",
                "Referrer-Policy": "no-referrer",
                "X-Storage-Provider": "cloudflare-r2",
                "X-Content-Type-Options": "nosniff",
              },
            });
          }
        } catch (error) {
          if (request.signal.aborted) return new Response(null, { status: 499 });
          console.error("[Media] R2 read failed; attempting legacy media store:", (error as Error)?.message ?? "unknown");
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.storage.from("manga-media").download(path);
        if (error || !data) return new Response("Not found", { status: 404 });
        return new Response(data, {
          headers: {
            "Content-Type": data.type || "image/jpeg",
            "Cache-Control": "private, max-age=300, must-revalidate",
                "Referrer-Policy": "no-referrer",
            "X-Storage-Provider": "supabase-legacy",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },

      POST: async ({ params, request }) => {
        const path = (params as { _splat?: string })._splat ?? "";

        if (path === "sign") {
          const access = await authorizeMember(request);
          if ("response" in access) return access.response;
          const rawLength = Number(request.headers.get("content-length") ?? "0");
          if (rawLength > 64 * 1024) return Response.json({ error: "request_too_large" }, { status: 413 });

          let body: { paths?: unknown };
          try {
            const rawBody = await request.text();
            if (rawBody.length > 64 * 1024) return Response.json({ error: "request_too_large" }, { status: 413 });
            body = JSON.parse(rawBody) as { paths?: unknown };
          } catch {
            return Response.json({ error: "invalid_json" }, { status: 400 });
          }
          if (!Array.isArray(body.paths) || body.paths.length < 1 || body.paths.length > 100
            || body.paths.some((value) => typeof value !== "string" || !validMediaKey(value))) {
            return Response.json({ error: "invalid_media_paths" }, { status: 400 });
          }

          const expires = Math.floor(Date.now() / 1000) + SIGNATURE_TTL_SECONDS;
          try {
            const signed = (body.paths as string[]).map((key) => {
              const signature = mediaSignature(key, expires);
              return { key, url: `${MEDIA_PREFIX}${key}?expires=${expires}&signature=${signature}` };
            });
            return Response.json({ signed, expiresAt: new Date(expires * 1000).toISOString() }, {
              headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
            });
          } catch {
            return Response.json({ error: "media_signing_not_configured" }, { status: 503 });
          }
        }

        if (path !== "upload" && path !== "upload-batch") return new Response("Not found", { status: 404 });

        const access = await authorizeAdmin(request);
        if ("response" in access) return access.response;

        if (path === "upload-batch") return uploadBatch(request,access.user.id);
        const directFolder = new URL(request.url).searchParams.get("folder");
        const contentLength = Number(request.headers.get("content-length") ?? "0");
        const tooLarge = (chapter: boolean) =>
          Response.json(
            {
              error: "file_too_large",
              message: chapter
                ? `Envie ${CHAPTER_SIZE_HINT}.`
                : "A imagem deve ter no máximo 10 MB.",
            },
            { status: 413 },
          );
        if (contentLength > CHAPTER_PAGE_MAX_BYTES + (directFolder === null ? 128 * 1024 : 0)) {
          return tooLarge(true);
        }

        let folder: string;
        let file: File | null = null;
        let thumbnail: File | undefined;
        if (directFolder !== null) {
          folder = directFolder;
          if (!folder.startsWith("chapters/"))
            return Response.json({ error: "invalid_folder" }, { status: 400 });
          // Proxies may forward a chunked body without Content-Length. Check the actual size below.
        } else {
          let form: FormData;
          try {
            form = await request.formData();
          } catch {
            return Response.json({ error: "invalid_form_data" }, { status: 400 });
          }
          const value = form.get("file");
          const folderValue = form.get("folder");
          if (!(value instanceof File) || typeof folderValue !== "string") {
            return Response.json({ error: "file_required" }, { status: 400 });
          }
          file = value;
          folder = folderValue.trim();
          const thumb = form.get("thumb");
          if (folder === "covers" && thumb instanceof File && thumb.size <= 120 * 1024 && thumb.size < file.size)
            thumbnail = thumb;
        }
        const allowedFolder =
          folder === "covers" ||
          folder === "banners" ||
          chapterFolder.test(folder);
        if (!allowedFolder) return Response.json({ error: "invalid_folder" }, { status: 400 });

        const chapter = folder.startsWith("chapters/");
        if(chapter){
          const denied=await checkAssignment(folder,access.user.id);
          if(denied)return denied;
        }
        const limit = chapter ? CHAPTER_PAGE_MAX_BYTES : MAX_BYTES;
        if (file && file.size > limit) return tooLarge(chapter);
        const body = await (file ?? request).arrayBuffer();
        if (body.byteLength > limit) return tooLarge(chapter);
        if (!body.byteLength) return Response.json({ error: "file_required" }, { status: 400 });
        return storeImage(folder,body,file?.type ?? request.headers.get("content-type") ?? "", thumbnail);
      },
    },
  },
});


const chapterFolder =
  /^chapters\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function checkAssignment(folder:string, person:string){
  const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
  const {data,error}=await (supabaseAdmin as SupabaseClient).rpc("editorial_upload",{person,book:folder.slice("chapters/".length)});
  // Until 0099 is installed the legacy admin authorization still applies.
  if(error?.code==="PGRST202")return;
  if(error)return Response.json({error:"permission_check_failed"},{status:500});
  if(data!==true)return Response.json({error:"work_reserved"},{status:403});
  return undefined;
}

async function uploadBatch(request: Request,person:string) {
  const length = Number(request.headers.get("content-length"));
  if (!Number.isSafeInteger(length) || length <= 0) return new Response(null, { status: 411 });
  if (length > GROUP_BYTES + 65536) return new Response(null, { status: 413 });
  const form = await request.formData().catch(() => null);
  const folder = form?.get("folder");
  const files = form?.getAll("pages") ?? [];
  if (
    typeof folder !== "string" ||
    !chapterFolder.test(folder) ||
    !files.length ||
    files.length > GROUP_LIMIT ||
    !files.every((file): file is File => file instanceof File && file.size > 0)
  )
    return new Response(null, { status: 400 });
  if (files.reduce((n, file) => n + file.size, 0) > GROUP_BYTES)
    return new Response(null, { status: 413 });
  const denied=await checkAssignment(folder,person);
  if(denied)return denied;
  const results = await Promise.all(
    files.map(async (file) => {
      try {
        const res = await storeImage(folder, await file.arrayBuffer(), file.type);
        const data = (await res.json()) as { url?: string; message?: string };
        if (res.ok && data.url) return { url: data.url, error: null };
        return { url: null, error: data.message ?? "Falha ao enviar página." };
      } catch {
        return { url: null, error: "Falha ao enviar página." };
      }
    }),
  );
  return Response.json({ results });
}

async function storeImage(folder: string, body: ArrayBuffer, declaredType: string, thumbnail?: File) {
  const chapter = folder.startsWith("chapters/");
  const mime = detectImageType(new Uint8Array(body));
  if (!mime || (!chapter && !["image/jpeg", "image/png", "image/webp"].includes(mime))) {
    const formats = chapter ? CHAPTER_FORMATS : "JPG, PNG ou WebP";
    return Response.json(
      {
        error: "unsupported_image",
        message: "Imagem inválida. Formatos aceitos: " + formats + ".",
      },
      { status: 415 },
    );
  }

  if (mime !== declaredType.toLowerCase()) {
    return Response.json(
      {
        error: "invalid_image_signature",
        message: "O arquivo não parece ser uma imagem válida deste formato.",
      },
      { status: 415 },
    );
  }
  const ext = IMAGE_EXTENSIONS[mime];

  const { getR2Config, putR2Object } = await import("@/lib/cloudflare-r2.server");
  const configuredR2 = getR2Config();
  const legacyKey = `${folder}/${crypto.randomUUID()}.${ext}`;

  if (!configuredR2) {
    // Keep administration uploads working until R2 secrets are configured.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.storage.from("manga-media").upload(legacyKey, body, {
      contentType: mime,
      upsert: false,
    });
    if (error) {
      console.error("[Legacy media upload] Failed:", error.message);
      return Response.json(
        {
          error: "legacy_media_upload_failed",
          message: "Não foi possível enviar a imagem para o armazenamento atual. Tente novamente.",
        },
        { status: 502 },
      );
    }
    return Response.json(
      {
        ok: true,
        provider: "supabase-legacy",
        path: legacyKey,
        url: `/api/public/media/${legacyKey}`,
      },
      { status: 201 },
    );
  }

  // Prefix separates R2 objects from all existing Supabase keys.
  let id: string = crypto.randomUUID();
  if (thumbnail && folder === "covers") {
    try {
      const bytes = await thumbnail.arrayBuffer();
      if (detectImageType(new Uint8Array(bytes)) === "image/webp") {
        await putR2Object(`r2/covers/v5-${id}-240.webp`, bytes, "image/webp");
        id = "v5-" + id;
      }
    } catch { /* Keep the original usable when the optional thumbnail fails. */ }
  }
  const key = `r2/${folder}/${id}.${ext}`;
  try {
    await putR2Object(key, body, mime);
  } catch (error) {
    const message = (error as Error)?.message;
    console.error("[R2 upload] Failed:", message ?? "unknown");
    return Response.json(
      {
        error:
          message === "cloudflare_r2_not_configured"
            ? "cloudflare_r2_not_configured"
            : "cloudflare_r2_upload_failed",
        message:
          "Não foi possível enviar ao Cloudflare R2. Confira as credenciais e permissões do bucket.",
      },
      { status: message === "cloudflare_r2_not_configured" ? 503 : 502 },
    );
  }

  return Response.json(
    { ok: true, provider: "cloudflare-r2", path: key, url: `/api/public/media/${key}` },
    { status: 201 },
  );
}
