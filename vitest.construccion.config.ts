import { defineConfig } from 'vitest/config';

/** Pruebas que construyen el sitio entero. Van aparte porque tardan y no pueden correr a la vez. */
export default defineConfig({
  test: {
    include: ['pruebas/construccion/**/*.prueba.ts'],
    environment: 'node',
    fileParallelism: false,
    testTimeout: 120_000,
  },
});
