import { defineConfig } from '@playwright/test';

/** Pruebas en Chrome de verdad. Cada una levanta o intercepta lo que necesita. */
export default defineConfig({
  testDir: 'pruebas/navegador',
  testMatch: '**/*.navegador.ts',
  fullyParallel: true,
  workers: 4,
  forbidOnly: process.env['CI'] !== undefined,
  reporter: 'list',
  // En la CI, Playwright llama a git para un informe que aquí no se hace, y `pnpm rapido` no puede saber qué lee git.
  captureGitInfo: { commit: false, diff: false },
  use: { channel: 'chrome', locale: 'es-ES' },
});
