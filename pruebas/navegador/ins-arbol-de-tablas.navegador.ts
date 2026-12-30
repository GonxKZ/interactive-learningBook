/** El árbol de tablas en Chrome: la página que entra crea las tablas que faltan y usa las que ya están. */
import { expect, test } from '@playwright/test';
import { abrir, alPaso, historia, pieza, recorrer, tocar } from '../lab03/en-marcha.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
const url = (): string => sitio?.url ?? '';
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-arbol-de-tablas/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

test('la primera página crea tres tablas, y la de al lado, ninguna', async ({ page }) => {
  const { lamina, errores } = await abrir(page, url(), 'una-sola-pagina');
  const cuentas = pieza(lamina, 'cuentas');
  await expect(cuentas).toContainText('tablas4 KiB');
  await alPaso(lamina, 1);
  await expect(pieza(lamina, 'la-que-entra')).toContainText('170');
  await alPaso(lamina, 5);
  await expect(pieza(lamina, 'la-que-entra')).toHaveCount(0);
  await expect(cuentas).toContainText('tablas16 KiB');
  await alPaso(lamina, 10);
  await expect(cuentas).toContainText('datos8 KiB');
  await expect(cuentas).toContainText('tablas16 KiB');
  await alPaso(lamina, 15);
  await expect(cuentas).toContainText('tablas20 KiB');
  await recorrer(page, lamina);
  await expect(cuentas).toContainText('tablas4 KiB');
  expect(errores).toEqual([]);
});

test('con muchas páginas, las separadas son dos mazos y las seguidas, uno', async ({ page }) => {
  const { lamina, errores } = await abrir(page, url(), 'juntas-y-separadas');
  await alPaso(lamina, 4);
  const [seguidas, separadas] = [historia(lamina, 0), historia(lamina, 1)];
  await expect(pieza(seguidas, 'cuentas')).toContainText('tablas16 KiB');
  await expect(pieza(separadas, 'cuentas')).toContainText('tablas268 KiB');
  await expect(pieza(seguidas, 'paginas').locator('.arb-hoja')).toHaveCount(64);
  await expect(pieza(seguidas, 'piso-0')).toHaveCount(0);
  await expect(pieza(separadas, 'piso-0').locator('.arb-hoja')).toHaveCount(64);
  // Cabe entero: no hay que deslizar nada para comparar un mazo con otro.
  const sobra = await separadas
    .locator('.arb-rollo')
    .evaluate((rollo) => rollo.scrollHeight - rollo.clientHeight);
  expect(sobra).toBeLessThanOrEqual(1);
  await pieza(separadas, 'piso-0').click({ position: { x: 5, y: 40 } });
  await expect(lamina.getByRole('dialog', { name: 'Las 64 PT' })).toBeVisible();
  expect(errores).toEqual([]);
});

test('todas las hojas miden lo mismo, sean de tablas o de datos', async ({ page }) => {
  const { lamina } = await abrir(page, url(), 'una-sola-pagina');
  await alPaso(lamina, 15);
  const medidas = await lamina.locator('.arb-hoja').evaluateAll((hojas) =>
    hojas.map((hoja) => {
      const { width, height } = hoja.getBoundingClientRect();
      return `${Math.round(width)} × ${Math.round(height)}`;
    }),
  );
  expect(medidas).toHaveLength(8);
  expect(new Set(medidas).size).toBe(1);
});

test('en un teléfono se tocan las tablas y los números de la que entra', async ({ page }) => {
  const { lamina, errores } = await abrir(page, url(), 'una-sola-pagina', 390);
  await alPaso(lamina, 2);
  await tocar(lamina, 'la-que-entra/numero-2', 'El número de la PDPT');
  await tocar(lamina, 'cuentas', 'Lo que cuesta');
  expect(errores).toEqual([]);
});
