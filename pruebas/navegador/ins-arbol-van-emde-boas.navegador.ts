/** Un árbol de van Emde Boas, en Chrome: el array mira diez casillas donde el árbol pasa por tres árboles. */
import { expect, test } from '@playwright/test';
import { abrir, alPaso, historia, pieza, recorrer, tocar } from '../lab03/en-marcha.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
const url = (): string => sitio?.url ?? '';
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-arbol-van-emde-boas/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

test('detrás del 4 va el 14, con diez casillas o con tres árboles', async ({ page }) => {
  const { lamina, errores } = await abrir(page, url(), 'el-siguiente');
  const cuenta = (cual: number) => pieza(historia(lamina, cual), 'cuenta');
  await alPaso(lamina, 1);
  await expect(cuenta(0)).toContainText('1 casilla');
  await expect(cuenta(1)).toContainText('…');
  await page.keyboard.press('End');
  await expect(cuenta(0)).toContainText('10 casillas');
  await expect(cuenta(1)).toContainText('3 árboles');
  for (const cual of [0, 1])
    await expect(historia(lamina, cual).locator('.veb-numero[data-sale]')).toHaveText('14');
  await recorrer(page, lamina);
  await expect(cuenta(0)).toContainText('0 casillas');
  expect(errores).toEqual([]);
});

test('en un teléfono se tocan el árbol entero, el resumen y un grupo', async ({ page }) => {
  const { lamina, errores } = await abrir(page, url(), 'en-su-grupo-o-en-otro', 390);
  await alPaso(lamina, 2);
  await tocar(lamina, 'raiz', 'El árbol entero');
  await tocar(lamina, 'resumen', 'El resumen');
  await tocar(lamina, 'grupo-2', 'El grupo 2');
  expect(errores).toEqual([]);
});
