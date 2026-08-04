import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const API = "http://localhost:5176";

export default defineConfig({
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
