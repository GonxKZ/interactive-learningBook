import { defineConfig } from '@playwright/test';

/** Pruebas en Chrome de verdad. Cada una levanta o intercepta lo que necesita. */
export default defineConfig({
  testDir: 'pruebas/navegador',
  testMatch: '**/*.navegador.ts',
  fullyParallel: true,
  workers: 4,
  // En las máquinas de GitHub, con cuatro a la vez, una prueba buena ha pasado de los 30 segundos de fábrica.
  timeout: 90_000,
  forbidOnly: process.env['CI'] !== undefined,
  reporter: 'list',
  use: { channel: 'chrome', locale: 'es-ES' },
});
