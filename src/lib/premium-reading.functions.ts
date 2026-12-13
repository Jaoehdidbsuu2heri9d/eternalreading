import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { readingMonthSchema } from "@/lib/premium/reading-stats";

export const getPremiumReadingStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(value => z.object({ month: readingMonthSchema }).parse(value))
  .handler(async ({ data, context }) => {
    const { loadPremiumReadingStats } = await import("@/lib/premium/reading-stats.server");
    return loadPremiumReadingStats(context.supabase, context.userId, data.month);
  });
