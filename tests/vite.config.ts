import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";
import { fileURLToPath } from "node:url";

export default defineConfig({
  root: process.cwd(),
  cacheDir: process.env["UI_HARNESS_VITE_CACHE_DIR"] || "node_modules/.vite-ui-harness",
  plugins: [react(), tailwindcss(), tsconfigPaths()],
  // Resolve before dependency scanning: this thin UI harness does not run
  // TanStack Start's server-function transform. Crate operations are not tested here.
  resolve: {
    alias: {
      "@/lib/cache/cache.functions": fileURLToPath(
        new URL("./fixtures/cache.functions.ts", import.meta.url),
      ),
      "@/lib/loot.functions": fileURLToPath(new URL("./fixtures/loot.functions.ts", import.meta.url)),
    },
  },
  server: { host: "127.0.0.1", port: 8080, strictPort: true },
});
