/** Los fallos de página en Chrome: reservar no gasta memoria, usarla sí, y `fork` no copia hasta que alguien escribe. */
import { expect, test } from '@playwright/test';
import { abrir, alPaso, historia, pieza, recorrer, tocar } from '../lab03/en-marcha.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
const url = (): string => sitio?.url ?? '';
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/laboratorios/lab03/fallos/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

test('después de `fork` los dos miran los mismos marcos, y al escribir se copia uno', async ({ page }) => {
  const { lamina, errores } = await abrir(page, url(), 'fork-sin-copiar');
  const suya = historia(lamina, 0);
  const marcos = (proceso: string) => suya.locator(`[data-pieza^="proceso-${proceso}/datos/pagina-"] b`);
  const ocupados = pieza(suya, 'ram').locator('[data-valor]');
  // La escena empieza con las tres páginas ya escritas: lo primero es el `fork`, y lo último, la escritura de A.
  await alPaso(lamina, 1);
  await expect(marcos('b')).toHaveText(await marcos('a').allTextContents());
  const antes = await ocupados.textContent();
  await alPaso(lamina, 5);
  await expect(marcos('a')).toHaveText(['0', '1', '2', '']);
  await expect(marcos('b')).toHaveText(['3', '1', '2', '']);
  await expect(ocupados).not.toHaveText(antes ?? '');
  await recorrer(page, lamina);
  expect(errores).toEqual([]);
});

test('en un teléfono se tocan las ventanas, los marcos y las cuentas', async ({ page }) => {
  const { lamina, errores } = await abrir(page, url(), 'la-primera-vez', 390);
  await alPaso(lamina, 5);
  await tocar(lamina, 'proceso-a/datos/pagina-0', 'Página 0 de datos, en A');
  await tocar(lamina, 'ram/marco-0', 'Marco 0');
  await tocar(lamina, 'cuentas', 'Cuentas');
  expect(errores).toEqual([]);
});
