import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const origin =
    loadEnv(mode, process.cwd(), "").VITE_API_ORIGIN ||
    process.env.VITE_API_ORIGIN ||
    "https://test.mindtech.kz";
  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        "/api": { target: origin, changeOrigin: true },
        "/ws": { target: origin, changeOrigin: true, ws: true },
      },
    },
    preview: { port: 4173 },
    build: { target: "es2022", assetsInlineLimit: 2048 },
  };
});
