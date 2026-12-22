import { defineConfig } from 'vitest/config';

/** Pruebas que construyen el sitio entero. Van aparte porque tardan. De una en una: a la vez solo se esperarían. */
export default defineConfig({
  test: {
    include: ['pruebas/construccion/**/*.prueba.ts'],
    environment: 'node',
    fileParallelism: false,
    testTimeout: 120_000,
  },
});
