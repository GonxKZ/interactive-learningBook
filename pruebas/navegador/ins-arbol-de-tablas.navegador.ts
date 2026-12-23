/** El árbol de tablas en Chrome: la página que entra crea las tablas que faltan y usa las que ya están. */
import { expect, test } from '@playwright/test';
import { abrir, alPaso, pieza, recorrer, tocar } from '../lab03/en-marcha.ts';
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

test('en un teléfono se tocan las tablas y los números de la que entra', async ({ page }) => {
  const { lamina, errores } = await abrir(page, url(), 'una-sola-pagina', 390);
  await alPaso(lamina, 2);
  await tocar(lamina, 'la-que-entra/numero-2', 'El número de la PDPT');
  await tocar(lamina, 'cuentas', 'Lo que cuesta');
  expect(errores).toEqual([]);
});
