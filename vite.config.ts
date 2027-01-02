// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// Nitro also reads this file for the Worker. Expose only the two public values to Vite.
import { vars } from "./wrangler.json";

const version = Date.now();
const define: Record<string, string> = { __ETERNAL_BUILD__: JSON.stringify(version) };
if (!process.env["VITE_SUPABASE_URL"]) {
  process.env["VITE_SUPABASE_URL"] = vars.SUPABASE_URL;
  define["import.meta.env.VITE_SUPABASE_URL"] = JSON.stringify(vars.SUPABASE_URL);
}
if (!process.env["VITE_SUPABASE_PUBLISHABLE_KEY"]) {
  process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] = vars.SUPABASE_PUBLISHABLE_KEY;
  define["import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY"] = JSON.stringify(
    vars.SUPABASE_PUBLISHABLE_KEY,
  );
}
process.env["SUPABASE_URL"] ??= process.env["VITE_SUPABASE_URL"];
process.env["SUPABASE_PUBLISHABLE_KEY"] ??= process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];

export default defineConfig({
  nitro: { preset: "cloudflare-module", cloudflare: { nodeCompat: true, deployConfig: true } },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  vite: {
    define,
    plugins: [
      {
        name: "eternal-version",
        apply: "build",
        generateBundle() {
          if (this.environment.name === "client") {
            this.emitFile({
              type: "asset",
              fileName: "eternal-version.json",
              source: JSON.stringify({ version }),
            });
          }
        },
      },
    ],
  },
});
