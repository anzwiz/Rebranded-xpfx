import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";

const port = Number(process.env.PORT) || 5175;
const basePath = process.env.BASE_PATH || "/";

/**
 * Extracts the npm package name from a module id.
 * Works with both flat node_modules and pnpm's nested
 * node_modules/.pnpm/<pkg@version>/node_modules/<pkg>/... structure.
 */
function pkgFromId(id: string): string {
  const parts = id.split("/node_modules/");
  const last = parts[parts.length - 1];
  const segs = last.split("/");
  return last.startsWith("@") ? `${segs[0]}/${segs[1]}` : segs[0];
}

export default defineConfig({
  base: basePath,
  plugins: [
    react(),
    tailwindcss(),
    runtimeErrorOverlay(),
    ...(process.env.NODE_ENV !== "production" &&
    process.env.REPL_ID !== undefined
      ? [
          await import("@replit/vite-plugin-cartographer").then((m) =>
            m.cartographer({
              root: path.resolve(import.meta.dirname, ".."),
            }),
          ),
          await import("@replit/vite-plugin-dev-banner").then((m) =>
            m.devBanner(),
          ),
        ]
      : []),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      "@assets": path.resolve(
        import.meta.dirname,
        "..",
        "..",
        "attached_assets",
      ),
    },
    dedupe: ["react", "react-dom"],
  },
  root: path.resolve(import.meta.dirname),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
    chunkSizeWarningLimit: 500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          const pkg = pkgFromId(id);

          // Charts: recharts pulls in a large D3 sub-tree (~400 KB together)
          if (
            pkg === "recharts" ||
            pkg.startsWith("d3-") ||
            pkg === "d3" ||
            pkg === "internmap" ||
            pkg === "robust-predicates" ||
            pkg === "victory-vendor"
          ) {
            return "chunk-charts";
          }

          // Animation: framer-motion is ~150 KB
          if (pkg === "framer-motion" || pkg === "motion") {
            return "chunk-motion";
          }

          // Radix UI primitives: ~20 packages total
          if (pkg.startsWith("@radix-ui/")) {
            return "chunk-radix";
          }

          // Data-fetching layer
          if (pkg.startsWith("@tanstack/")) {
            return "chunk-query";
          }

          // Icons: lucide + react-icons
          if (pkg === "lucide-react" || pkg === "react-icons") {
            return "chunk-icons";
          }

          // Forms: react-hook-form + zod validation
          if (
            pkg === "react-hook-form" ||
            pkg === "@hookform/resolvers" ||
            pkg === "zod"
          ) {
            return "chunk-forms";
          }

          // Date utilities
          if (pkg === "date-fns" || pkg === "react-day-picker") {
            return "chunk-dates";
          }

          // React core + everything else in one vendor chunk
          // (avoids the circular vendor <-> react-vendor warning)
          return "chunk-vendor";
        },
      },
    },
  },
  server: {
    port,
    strictPort: true,
    host: "0.0.0.0",
    allowedHosts: true,
    fs: { strict: true },
  },
  preview: {
    port,
    host: "0.0.0.0",
    allowedHosts: true,
  },
});
