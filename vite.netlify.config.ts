import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { TanStackRouterVite } from "@tanstack/router-plugin/vite";
import tsconfigPaths from "vite-tsconfig-paths";

// Build config para deploy no Netlify (SPA client-only).
// Não usa TanStack Start SSR — todo o estado é localStorage + Supabase client-side.
export default defineConfig({
  plugins: [
    TanStackRouterVite({ target: "react", autoCodeSplitting: true }),
    react(),
    tailwindcss(),
    tsconfigPaths(),
  ],
  build: {
    outDir: "dist-netlify",
    emptyOutDir: true,
  },
  define: {
    "import.meta.env.SSR": false,
  },
});
