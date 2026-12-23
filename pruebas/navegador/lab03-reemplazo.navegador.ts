/** Qué página se va, en Chrome: los marcos cambian con cada petición y las dos historias van a la vez. */
import { expect, test } from '@playwright/test';
import { abrir, alPaso, historia, pieza, recorrer, tocar } from '../lab03/en-marcha.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
const url = (): string => sitio?.url ?? '';
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/laboratorios/lab03/reemplazo/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

test('con más marcos hay más fallos, y las dos historias van a la vez', async ({ page }) => {
  const { lamina, errores } = await abrir(page, url(), 'mas-sitio-y-peor');
  const marco = (cual: number) => pieza(historia(lamina, cual), 'memoria/marco-0').locator('b');
  await expect(marco(0)).toHaveText('libre');
  await alPaso(lamina, 4);
  await expect(marco(0)).toHaveText('4');
  await expect(marco(1)).toHaveText('1');
  // Las dos historias van a la misma hora, y la que falla más acaba más tarde: se mira el final de la tira.
  await lamina.getByRole('slider').press('End');
  await expect(pieza(historia(lamina, 0), 'cuentas')).toContainText('9 fallos de 12');
  await expect(pieza(historia(lamina, 1), 'cuentas')).toContainText('10 fallos de 12');
  await recorrer(page, lamina);
  await expect(marco(0)).toHaveText('libre');
  expect(errores).toEqual([]);
});

test('en un teléfono se tocan los marcos, sus bits y las peticiones', async ({ page }) => {
  const { lamina, errores } = await abrir(page, url(), 'el-reloj', 390);
  await alPaso(lamina, 2);
  await tocar(lamina, 'memoria/marco-0', 'Marco 0');
  await tocar(lamina, 'memoria/marco-0/bit-de-uso', 'Bit de uso del marco 0');
  await tocar(lamina, 'manecilla', 'Manecilla del reloj');
  expect(errores).toEqual([]);
});
