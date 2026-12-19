import path from "path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // En développement, les appels /api vont vers `npm run dev:api` (port 3001).
  server: { proxy: { '/api': 'http://localhost:3001' } },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
