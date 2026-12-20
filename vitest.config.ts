import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // La génération réelle d'un PDF prend un peu de temps au premier appel (polices).
    testTimeout: 20_000,
  },
});
