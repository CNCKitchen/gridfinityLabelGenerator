import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The generator for cnckitchen.com, built next to the standalone page.
// app.js and app.css keep their names, because the site links to them.
export default defineConfig({
  plugins: [react()],
  base: "./",
  build: {
    outDir: "dist/embed",
    cssCodeSplit: false,
    rollupOptions: {
      input: "src/embed.tsx",
      preserveEntrySignatures: "strict",
      output: {
        entryFileNames: "app.js",
        chunkFileNames: "assets/[name]-[hash].js",
        assetFileNames: (asset) => (asset.names.some((n) => n.endsWith(".css")) ? "app.css" : "assets/[name]-[hash][extname]"),
      },
    },
  },
});
