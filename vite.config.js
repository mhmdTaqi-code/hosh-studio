import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const API = "http://localhost:5176";

export default defineConfig({
  // "/" on the Node server and on a custom domain; GitHub Pages serves the repo
  // from a subpath, so CI sets VITE_BASE=/hosh-studio/.
  base: process.env.VITE_BASE || "/",
  plugins: [react()],
  server: {
    port: 5175,
    proxy: {
      "/api": { target: API, changeOrigin: true },
      "/uploads": { target: API, changeOrigin: true }
    }
  },
  build: { outDir: "dist", chunkSizeWarningLimit: 1200 }
});
