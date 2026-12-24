/** Un recorrido dentro de otro, en Chrome: cada número que da el invitado abre otra fila entera. */
import { expect, test } from '@playwright/test';
import { abrir, alPaso, historia, pieza, recorrer, tocar } from '../lab03/en-marcha.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
const url = (): string => sitio?.url ?? '';
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-recorrido-bidimensional/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

test('son veinticuatro lecturas, y cuatro sin hipervisor', async ({ page }) => {
  const { lamina, errores } = await abrir(page, url(), 'veinticuatro');
  const [dentro, fuera] = [historia(lamina, 0), historia(lamina, 1)];
  const cuantas = (suya: typeof dentro) => pieza(suya, 'cuenta/esta').locator('[data-valor]');
  await expect(cuantas(dentro)).toHaveText('0');
  await alPaso(lamina, 5);
  await expect(dentro.locator('.rec-casilla[data-como="leida"]')).toHaveCount(5);
  await expect(pieza(dentro, 'fila-2').locator('.rec-donde')).not.toHaveText('');
  await expect(pieza(dentro, 'fila-3').locator('.rec-donde')).toHaveText('');
  await alPaso(lamina, 24);
  await expect(cuantas(dentro)).toHaveText('24');
  await expect(cuantas(fuera)).toHaveText('4');
  await recorrer(page, lamina);
  await expect(cuantas(dentro)).toHaveText('0');
  expect(errores).toEqual([]);
});

test('en un teléfono se tocan las casillas, las filas y lo guardado', async ({ page }) => {
  const { lamina, errores } = await abrir(page, url(), 'la-pagina-de-al-lado', 390);
  await alPaso(lamina, 5);
  await tocar(lamina, 'fila-1/invitado', 'La entrada del invitado');
  await tocar(lamina, 'fila-1', 'La primera tabla del invitado', '.rec-que');
  await tocar(lamina, 'guardado/fisicas', 'De «física» a marco');
  expect(errores).toEqual([]);
});
