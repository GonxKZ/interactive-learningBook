/** Las etiquetas de memoria en Chrome: lo que se sale por poco pasa, y lo que llega al vecino avisa. */
import { expect, test } from '@playwright/test';
import { abrir, alPaso, pieza, recorrer, tocar } from '../lab03/en-marcha.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
const url = (): string => sitio?.url ?? '';
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-etiquetas-de-memoria/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

test('el byte 24 no es suyo y pasa, y el 32 ya avisa', async ({ page }) => {
  const { lamina, errores } = await abrir(page, url(), 'pasarse-por-poco');
  const uso = lamina.locator('.etm-uso').first();
  await alPaso(lamina, 2);
  await expect(lamina.locator('.etm-bytes > i[data-como="sobra"]')).toHaveCount(8);
  await alPaso(lamina, 4);
  await expect(uso).toHaveAttribute('data-como', 'calla');
  await alPaso(lamina, 6);
  await expect(uso).toHaveAttribute('data-como', 'avisa');
  await expect(pieza(lamina, 'cuenta')).toContainText('1 con aviso, 2 sin él');
  await recorrer(page, lamina);
  await expect(pieza(lamina, 'cuenta')).toContainText('0 con aviso, 0 sin él');
  expect(errores).toEqual([]);
});

test('en un teléfono se tocan los granos, los punteros y la cuenta', async ({ page }) => {
  const { lamina, errores } = await abrir(page, url(), 'el-puntero-viejo', 390);
  await alPaso(lamina, 4);
  await tocar(lamina, 'memoria/grano-1', 'Grano 1');
  await tocar(lamina, 'punteros/a', 'Puntero A');
  await tocar(lamina, 'cuenta', 'Los usos equivocados');
  expect(errores).toEqual([]);
});
