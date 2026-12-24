/** Un array ordenado con huecos, en Chrome: meter siempre por delante corre a todas o solo a unas pocas. */
import { expect, test } from '@playwright/test';
import { abrir, alPaso, historia, pieza, recorrer, tocar } from '../lab03/en-marcha.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
const url = (): string => sitio?.url ?? '';
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-archivo-ordenado/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

test('sin huecos se mueven 136 elementos, y con huecos, menos', async ({ page }) => {
  const { lamina, errores } = await abrir(page, url(), 'siempre-delante');
  const escritos = (cual: number) => pieza(historia(lamina, cual), 'cuenta').locator('[data-valor]');
  await alPaso(lamina, 1);
  await expect(escritos(0)).toHaveText('1');
  await alPaso(lamina, 16);
  await expect(escritos(0)).toHaveText('136');
  await expect(escritos(1)).not.toHaveText('136');
  await expect(historia(lamina, 1).locator('.aho-casilla[data-nueva]')).toHaveText('4');
  await recorrer(page, lamina);
  await expect(escritos(0)).toHaveText('0');
  expect(errores).toEqual([]);
});

test('en un teléfono se tocan los trozos, la ventana y la cuenta', async ({ page }) => {
  const { lamina, errores } = await abrir(page, url(), 'siempre-delante', 390);
  await alPaso(lamina, 6);
  await tocar(lamina, 'array/trozo-0', 'Las casillas 0 a 3');
  await tocar(lamina, 'ventana', 'Lo último que se ha tocado');
  await tocar(lamina, 'cuenta', 'Lo que se ha escrito');
  expect(errores).toEqual([]);
});
