import { randomUUID } from 'node:crypto';
import { defineConfig } from '@playwright/test';

const DIBUJOS = ['**/vistas.navegador.ts', '**/sitio-de-tu-historia.navegador.ts'];
const EN_3D = ['**/gesto-de-la-lamina.navegador.ts', '**/levantable.navegador.ts'];

// Los procesos que arranca Playwright la heredan, y con ella comparten los libros que construyen.
process.env['ESTRATOS_TANDA'] ??= randomUUID();

/** Pruebas en Chrome de verdad. Cada una levanta o intercepta lo que necesita. */
export default defineConfig({
  testDir: 'pruebas/navegador',
  testMatch: '**/*.navegador.ts',
  fullyParallel: true,
  workers: 4,
  // En las máquinas de GitHub, con cuatro a la vez, una prueba buena ha pasado de los 30 segundos de fábrica.
  timeout: 90_000,
  forbidOnly: process.env['CI'] !== undefined,
  // Cada fallo se escribe cuando pasa: si la máquina se para a mitad, lo que llevaba visto no se pierde.
  reporter: [['list', { printFailuresInline: true }]],
  use: { channel: 'chrome', locale: 'es-ES' },
  // Los dibujos tardan cinco veces más que lo demás y no miran el libro construido: en la CI van en otras máquinas.
  repeatEach: 25,
  projects: [
    { name: 'paginas', testIgnore: [...DIBUJOS, ...EN_3D] },
    { name: 'dibujos', testMatch: DIBUJOS },
    // Mueven láminas en 3D sin tarjeta gráfica, y alguna mide lo que tarda. Con algo al lado no salen las cuentas.
    { name: 'en-3d', testMatch: EN_3D },
  ],
});
