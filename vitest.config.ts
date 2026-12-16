import { defineConfig } from 'vitest/config';

/**
 * Convención de nombres:
 *   *.prueba.ts       ejemplos concretos (qué hace)
 *   *.propiedades.ts  propiedades generadas con fast-check (qué es siempre cierto)
 */
export default defineConfig({
  test: {
    include: ['{src,herramientas,integraciones,servidor,pruebas}/**/*.{prueba,propiedades}.{ts,tsx}'],
    exclude: ['**/node_modules/**', '.worktrees/**', '.stryker-tmp/**', 'dist/**', 'pruebas/construccion/**'],
    environment: 'node',
    setupFiles: ['pruebas/configuracion/propiedades.ts'],
    globals: false,
    clearMocks: true,
    restoreMocks: true,
    testTimeout: 20_000,
    coverage: {
      provider: 'v8',
      include: ['src/domain/**/*.ts', 'src/application/**/*.ts', 'src/infrastructure/**/*.ts'],
      exclude: ['**/*.{prueba,propiedades}.ts', '**/_pruebas/**', '**/*.d.ts'],
      reporter: ['text-summary', 'html', 'json-summary'],
      thresholds: {
        'src/domain/**': { statements: 95, branches: 90, functions: 95, lines: 95 },
        'src/application/**': { statements: 90, branches: 85, functions: 90, lines: 90 },
      },
    },
  },
});
