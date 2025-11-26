import path from "path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

console.log(import.meta.env.DEV);
console.log(import.meta.env.PROD);

// https://vitejs.dev/config/
export default defineConfig(async () => ({
  // base:
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  clearScreen: false,
  server: {
    port: 8080,
    strictPort: true,
  },
}));
