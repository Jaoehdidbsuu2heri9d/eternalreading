import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const eventSchema = z.object({ id: z.string().min(1), event: z.string(), payment: z.object({ id: z.string().min(1) }).optional(), subscription: z.object({ id: z.string().min(1) }).optional() });

export const Route = createFileRoute("/api/public/asaas-webhook")({
  staticData: { sitemap: false },
  server: { handlers: { POST: async ({ request }) => {
    const { verifyConnectionWebhook, confirmConnectionPayment } = await import("@/lib/billing/asaas-connection.server");
    if (!verifyConnectionWebhook(request)) return new Response("unauthorized", { status: 401 });
    const raw = await request.text();
    if (raw.length > 200_000) return new Response("too large", { status: 413 });
    let event: z.infer<typeof eventSchema>;
    try { event = eventSchema.parse(JSON.parse(raw)); } catch { return new Response("invalid event", { status: 400 }); }
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      if (event.event.startsWith("PAYMENT_") && event.payment) {
        await confirmConnectionPayment(supabaseAdmin, event.payment.id, event.id);
      } else if (["SUBSCRIPTION_DELETED", "SUBSCRIPTION_INACTIVATED"].includes(event.event) && event.subscription) {
        const { applyEvent } = await import("@/lib/billing/service.server");
        await applyEvent(supabaseAdmin, "asaas", { eventId: event.id, rawType: event.event, type: "subscription_canceled", externalSubscriptionId: event.subscription.id, payment: null }, { id: event.id, event: event.event, subscription: event.subscription });
      }
      return Response.json({ ok: true });
    } catch (error) {
      console.error("Asaas confirmation failed", error instanceof Error ? error.message : "unknown error");
      return new Response("confirmation failed", { status: 500 });
    }
  } } },
});