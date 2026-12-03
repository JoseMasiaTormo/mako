import { defineConfig } from "vitest/config";

// Los tests de rachas dependen de la hora local: se fija la de Madrid para que den lo mismo
// en cualquier ordenador.
process.env.TZ = "Europe/Madrid";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
  },
});
