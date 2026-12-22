import { glob } from 'node:fs/promises';
import { matchesGlob } from 'node:path';
import { expect, it } from 'vitest';
import navegador from '../../playwright.config.ts';
import unitarias from '../../vitest.config.ts';
import construccion from '../../vitest.construccion.config.ts';

/** Un archivo con nombre de prueba en una carpeta que nadie mira no falla nunca, y parece que protege algo. */
const FUERA = ['node_modules', '.worktrees', '.stryker-tmp', '.equipo', '.cache', 'dist'];

const encaja = (archivo: string, patrones: readonly string[] = []): boolean =>
  patrones.some((patron) => matchesGlob(archivo, patron));

const DE_NAVEGADOR = [navegador.testMatch]
  .flat()
  .filter((patron) => typeof patron === 'string')
  .map((patron) => `${navegador.testDir ?? '.'}/${patron}`);

const seEjecuta = (archivo: string): boolean =>
  [unitarias, construccion].some(
    ({ test }) => encaja(archivo, test?.include) && !encaja(archivo, test?.exclude),
  ) || encaja(archivo, DE_NAVEGADOR);

it('cada archivo con nombre de prueba lo ejecuta alguien', async () => {
  const archivos: string[] = [];
  const buscados = glob('**/*.{prueba,propiedades,navegador}.{ts,tsx}', {
    exclude: (ruta) => FUERA.includes(ruta.split('/').at(-1) ?? ''),
  });
  for await (const archivo of buscados) archivos.push(archivo);
  expect(archivos.length).toBeGreaterThan(100);
  expect(archivos.filter((archivo) => !seEjecuta(archivo)).toSorted()).toEqual([]);
});

it.each([
  'contenido/laminas/lam-direccion/montaje.prueba.ts',
  'pruebas/navegador/portada.navegador.tsx',
  'src/ui/portada.navegador.ts',
  'docs/ejemplo.propiedades.ts',
])('avisaría de %s', (archivo) => {
  expect(seEjecuta(archivo)).toBe(false);
});
