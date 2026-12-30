/**
 * Lo que se puede cambiar tocando los dos dibujos: quitar una función o cambiar el tipo de las variables, y subir un miembro,
 * cambiarlo de tipo o ponerle algo delante. Que cada uno enseñe lo que dice su motor ya lo mira `vistas.navegador.ts`.
 */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMesas } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';
import { abrirEscena, avanzar, pieza } from '../laboratorio/vista-viva.ts';

test.describe.configure({ mode: 'default', timeout: 120_000 });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(240_000);
  sitio = await servirMesas();
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const abrir = (page: Page, mesa: string, escena: string, ancho?: number) =>
  abrirEscena(page, `${sitio?.url ?? ''}mesa/${mesa}`, escena, ancho);
const nota = (mesa: Locator): Locator => mesa.locator('.nota');
/** La ficha de un argumento, si se ha quedado en esa función. */
const fichaEn = (mesa: Locator, funcion: number, argumento: string): Locator =>
  pieza(mesa, `funcion-${String(funcion)}/${argumento}`).locator(`[data-pieza="argumento-${argumento}"]`);
const alFinal = (mesa: Locator): Promise<void> =>
  mesa.getByRole('slider', { name: 'La tira del tiempo' }).press('End');

test('al quitar `f(int&&)`, lo que recogía cae hasta la siguiente que le vale', async ({ page }) => {
  const mesa = await abrir(page, 'ins-tabla-de-ligaduras', 'las-cuatro');
  await avanzar(mesa, 0, 4);
  await expect(fichaEn(mesa, 1, 'mover-n')).toBeVisible();

  await pieza(mesa, 'funcion-1').click();
  await expect(pieza(mesa, 'funcion-1')).not.toContainText('✓');
  await expect(nota(mesa)).toHaveCount(0);
  await alFinal(mesa);
  await expect(fichaEn(mesa, 2, 'mover-n')).toBeVisible();
});

test('con un `double`, `n` acaba en `f(int&&)`, que recibe un `int` recién hecho', async ({ page }) => {
  const mesa = await abrir(page, 'ins-tabla-de-ligaduras', 'las-cuatro', 390);
  await pieza(mesa, 'tipo').click();
  await expect(pieza(mesa, 'tipo')).toHaveText('double');
  await alFinal(mesa);
  await expect(fichaEn(mesa, 1, 'n')).toHaveText('int');
});

test('subir `luz` por encima de `x` deja la clase en 16 bytes', async ({ page }) => {
  const mesa = await abrir(page, 'ins-disposicion-de-una-clase', 'como-se-escribio');
  await alFinal(mesa);
  await expect(pieza(mesa, 'objeto')).toContainText('Mide 24 bytes');
  await pieza(mesa, 'miembro-luz/sitio').click();
  await expect(nota(mesa)).toHaveCount(0);
  await alFinal(mesa);
  await expect(pieza(mesa, 'objeto')).toContainText('Mide 16 bytes');
});

test('un miembro al que se le pone `static` sale del objeto, en media hoja y en un teléfono', async ({
  page,
}) => {
  for (const ancho of [undefined, 320]) {
    const mesa = await abrir(page, 'ins-disposicion-de-una-clase', 'tu-clase', ancho);
    await alFinal(mesa);
    await expect(pieza(mesa, 'objeto')).toContainText('Mide 24 bytes');
    await pieza(mesa, 'miembro-x/delante').click();
    await alFinal(mesa);
    await expect(pieza(mesa, 'fuera')).toContainText('double x');
    await expect(pieza(mesa, 'objeto')).toContainText('Mide 6 bytes');
  }
});
