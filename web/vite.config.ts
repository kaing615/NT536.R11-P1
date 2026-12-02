import { defineConfig } from "vite";
import path from "node:path";

/** Bản demo: loại debug panel khỏi bundle. */
const isDemo = process.env.NODE_ENV === "production" || process.argv.includes("demo");

export default defineConfig(({ mode }) => ({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  define: {
    __ORION_DEMO_BUILD__: JSON.stringify(mode === "demo" || isDemo),
    // Cursor / custom Vite client may reference this; keep empty in local/dev.
    __WS_TOKEN__: JSON.stringify(process.env.WS_TOKEN ?? ""),
  },
  server: {
    host: true,
    port: 5173,
  },
  preview: {
    host: true,
    port: 4173,
  },
  build: {
    target: "es2022",
    sourcemap: mode !== "demo" && mode !== "pages",
  },
}));
