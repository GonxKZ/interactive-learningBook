/** La TLB y el recorrido en Chrome: con una página de más, la que sale es la que se va a necesitar. */
import { expect, test } from '@playwright/test';
import { abrir, alPaso, historia, pieza, recorrer, tocar } from '../lab03/en-marcha.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
const url = (): string => sitio?.url ?? '';
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-tlb-y-recorrido/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

test('con nueve páginas y ocho huecos, la primera sale justo antes de volver a hacer falta', async ({
  page,
}) => {
  const { lamina, errores } = await abrir(page, url(), 'una-pagina-de-mas');
  const suya = historia(lamina, 0);
  const tlb = pieza(suya, 'tlb').locator('[data-valor]');
  const dentro = suya.locator('[data-pieza^="pagina-"][data-traducida]');
  await expect(tlb).toHaveText('0 de 8');
  await alPaso(lamina, 8);
  await expect(tlb).toHaveText('8 de 8');
  await expect(dentro).toHaveCount(8);
  await expect(pieza(suya, 'pagina-0')).toHaveAttribute('data-traducida', '');
  await alPaso(lamina, 9);
  await expect(pieza(suya, 'pagina-0')).not.toHaveAttribute('data-traducida');
  await expect(pieza(suya, 'cuenta/aciertos')).toContainText('0');
  await recorrer(page, lamina);
  await expect(tlb).toHaveText('0 de 8');
  expect(errores).toEqual([]);
});

test('en un teléfono se tocan los huecos, las páginas y la dirección', async ({ page }) => {
  const { lamina, errores } = await abrir(page, url(), 'una-pagina-de-mas', 390);
  await alPaso(lamina, 2);
  await tocar(lamina, 'pagina-0', 'La página 0');
  await tocar(lamina, 'tlb', 'La TLB');
  await tocar(lamina, 'direccion/byte', 'Posición en la página');
  expect(errores).toEqual([]);
});
