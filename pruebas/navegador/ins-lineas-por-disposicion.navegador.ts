/** Las líneas que trae cada manera de guardar, en Chrome: el mismo trabajo, con treinta y dos o con ocho. */
import { expect, test } from '@playwright/test';
import { abrir, alPaso, historia, pieza, recorrer, tocar } from '../lab03/en-marcha.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
const url = (): string => sitio?.url ?? '';
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-lineas-por-disposicion/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

test('mover las 32 trae treinta y dos líneas o solo ocho', async ({ page }) => {
  const { lamina, errores } = await abrir(page, url(), 'mover');
  const traidas = (cual: number) => historia(lamina, cual).locator('.lpd-linea[data-traida]');
  await alPaso(lamina, 4);
  await expect(traidas(0)).toHaveCount(4);
  await expect(traidas(1)).toHaveCount(1);
  await alPaso(lamina, 32);
  await expect(traidas(0)).toHaveCount(32);
  await expect(traidas(1)).toHaveCount(8);
  await expect(pieza(historia(lamina, 0), 'cuenta')).toContainText('25 %');
  await expect(pieza(historia(lamina, 1), 'cuenta')).toContainText('100 %');
  await recorrer(page, lamina);
  await expect(traidas(0)).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('en un teléfono se tocan las líneas y la cuenta', async ({ page }) => {
  const { lamina, errores } = await abrir(page, url(), 'una-suelta', 390);
  await alPaso(lamina, 1);
  await tocar(lamina, 'memoria/linea-1', 'Línea 1');
  await tocar(lamina, 'cuenta', 'Lo que se aprovecha');
  expect(errores).toEqual([]);
});
