import { createServerFn } from "@tanstack/react-start";
import { getRequest, setResponseHeader } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { actionSchema, requestSchema } from "./policy";

export const getSharedRead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((value) => requestSchema.parse(value))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    if (context.claims.role !== "authenticated") throw new Error("Acesso restrito.");
    const { instance, serve } = await import("./service.server");
    return serve(instance(new URL(getRequest().url).host), context.supabase, data);
  });

export const manageSharedReads = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((value) => actionSchema.parse(value))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    if (context.claims.role !== "authenticated") throw new Error("Acesso restrito.");
    const { instance, manage } = await import("./service.server");
    return manage(instance(new URL(getRequest().url).host), context.supabase, context.userId, data);
  });
