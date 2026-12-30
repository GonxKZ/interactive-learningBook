import { defineConfig } from 'vitest/config';

/**
 * Convención de nombres:
 *   *.prueba.ts       ejemplos concretos (qué hace)
 *   *.propiedades.ts  propiedades generadas con fast-check (qué es siempre cierto)
 */
export default defineConfig({
  test: {
    // Al mutar, solo las que elige `herramientas/calidad/pruebas-cercanas.ts`.
    include: process.env['PRUEBAS_DE_LA_MUTACION']?.split(',') ?? [
      '{src,herramientas,integraciones,servidor,pruebas}/**/*.{prueba,propiedades}.{ts,tsx}',
    ],
    exclude: ['**/node_modules/**', '.worktrees/**', '.stryker-tmp/**', 'dist/**', 'pruebas/construccion/**'],
    environment: 'node',
    setupFiles: ['pruebas/configuracion/propiedades.ts'],
    globals: false,
    clearMocks: true,
    restoreMocks: true,
    // `pruebas/arquitectura/reglas.prueba.ts` carga los tipos del proyecto entero, que ya no caben en los 4 GB que pone Node.
    // Es un tope: las demás pruebas gastan lo de siempre.
    execArgv: ['--max-old-space-size=8192'],
    // Con el código preparado para mutar, una prueba larga tarda varias veces más. De los mutantes que no acaban se
    // ocupa Stryker, que lleva su propio tiempo.
    testTimeout: process.env['MESAS_DE_LA_MUTACION'] === undefined ? 20_000 : 240_000,
    coverage: {
      provider: 'v8',
      include: ['src/domain/**/*.ts', 'src/application/**/*.ts', 'src/infrastructure/**/*.ts'],
      exclude: ['**/*.{prueba,propiedades}.ts', '**/_pruebas/**', '**/*.d.ts'],
      reporter: ['text-summary', 'html', 'json-summary'],
      // En GitHub las pruebas se reparten en varias máquinas. Una sola no llega al mínimo: se mira al juntarlas.
      thresholds:
        process.env['COBERTURA_POR_PARTES'] === undefined
          ? {
              'src/domain/**': { statements: 95, branches: 90, functions: 95, lines: 95 },
              'src/application/**': { statements: 90, branches: 85, functions: 90, lines: 90 },
            }
          : {},
    },
  },
});
