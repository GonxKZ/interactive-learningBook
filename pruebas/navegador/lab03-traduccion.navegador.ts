/** La traducción de una dirección en Chrome: cada índice abre su tabla, y con la TLB las tablas se quedan cerradas. */
import { expect, test } from '@playwright/test';
import { abrir, alPaso, historia, pieza, recorrer, tocar } from '../lab03/en-marcha.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
const url = (): string => sitio?.url ?? '';
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/laboratorios/lab03/traduccion/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

test('cada trozo de la dirección abre la tabla siguiente, hasta llegar al dato', async ({ page }) => {
  const { lamina, errores } = await abrir(page, url(), 'cuatro-lecturas-para-una');
  const abiertas = lamina.locator('.trad-nivel:is([data-situacion="leida"], [data-situacion="toca"])');
  const leidas = pieza(lamina, 'cuentas').locator('[data-valor]');
  await alPaso(lamina, 4);
  await expect(abiertas).toHaveCount(1);
  await expect(leidas).toHaveText('0');
  for (const [paso, tablas] of [
    [5, 2],
    [6, 3],
    [7, 4],
  ] as const) {
    await alPaso(lamina, paso);
    await expect(abiertas).toHaveCount(tablas);
    await expect(leidas).toHaveText(String(paso - 4));
  }
  await alPaso(lamina, 9);
  await expect(leidas).toHaveText('4');
  // El marco y el desplazamiento, juntos, son la dirección física.
  await expect(pieza(lamina, 'ram/marco-abc')).toContainText('x = 42');
  await expect(lamina.locator('.trad-ram')).toContainText('0xabc010');
  expect(errores).toEqual([]);
});

test('al saltar de página se vuelven a leer las tablas, y lo que ya se sabía se ahorra', async ({ page }) => {
  const { lamina, errores } = await abrir(page, url(), 'la-chuleta', 390);
  const ahorradas = pieza(historia(lamina, 0), 'cuentas').locator('[data-ahorrada]');
  const enLaMisma = pieza(historia(lamina, 1), 'cuentas').locator('[data-ahorrada]');
  await alPaso(lamina, 1);
  await expect(ahorradas).toHaveCount(0);
  // Las dos van a la par en viajes a la RAM. Con uno más, el que lee seguido ya tiene otro número y el que salta, todavía no.
  await alPaso(lamina, 2);
  await expect(ahorradas).toHaveCount(0);
  await expect(enLaMisma).toHaveCount(4);
  await alPaso(lamina, 3);
  await expect(ahorradas).toHaveCount(3);
  await recorrer(page, lamina);
  await expect(ahorradas).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('al tocar una pieza sale su nota', async ({ page }) => {
  const { lamina } = await abrir(page, url(), 'cuatro-lecturas-para-una', 390);
  await tocar(lamina, 'cuentas', 'Cuentas');
  // En medio de la tabla está uno de sus bits: la tabla se toca por su nombre.
  await tocar(lamina, 'tabla-1000', 'PML4 de A', '.trad-nombre');
  await tocar(lamina, 'direccion', 'Dirección virtual');
});
