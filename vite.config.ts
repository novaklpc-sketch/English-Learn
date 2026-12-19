import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [react()],
  // O SDK da Anthropic fica num pedaço separado, carregado só nas telas de conversa e diagnóstico.
  build: { chunkSizeWarningLimit: 600 },
  test: {
    include: ["tests/**/*.test.ts"],
  },
});
