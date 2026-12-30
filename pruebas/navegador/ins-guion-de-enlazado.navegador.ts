/** El guion de enlazado en Chrome: cada sección sale de su archivo y cae en su memoria, y el arranque copia la caja. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { SIN_AT } from '#dominio/instrumentos/ins-guion-de-enlazado/guiones.ts';
import { calentar } from '../laboratorio/calentar.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async ({ browser }) => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-guion-de-enlazado/Vista.muestra.astro');
  await calentar(browser, sitio.url);
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`);
const tira = (mesa: Locator): Locator => mesa.locator('.tira').getByRole('slider');
const memoria = (historia: Locator, cual: 'flash' | 'sram'): Locator =>
  historia.locator(`.enlazado-memoria[data-cual="${cual}"]`);

/** Una escena despierta, sin apuesta y en ese paso. */
async function abrir(pagina: Page, escena: string, ancho = 1100, alto = 900): Promise<Locator> {
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.goto(sitio?.url ?? '');
  const mesa = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await mesa.scrollIntoViewIfNeeded();
  await expect(mesa).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  const sinApostar = mesa.getByRole('button', { name: 'Prefiero mirar sin apostar' });
  if (await sinApostar.isVisible()) await sinApostar.click();
  return mesa;
}

async function alPaso(mesa: Locator, paso: number): Promise<void> {
  await tira(mesa).press('Home');
  for (let dados = 0; dados < paso; dados += 1) await tira(mesa).press('ArrowRight');
  await expect(mesa.locator('.banco__paso')).toHaveText(new RegExp(`^Paso ${String(paso)} `, 'u'));
}

/** Lo que hay en el centro de la pieza es ella o algo suyo: ni está fuera del dibujo ni la tapa otra. */
const estaALaVista = (una: Locator): Promise<boolean> =>
  una.evaluate((elemento) => {
    const { x, y, width, height } = elemento.getBoundingClientRect();
    return elemento.contains(document.elementFromPoint(x + width / 2, y + height / 2));
  });

test('los datos caen en la flash y dejan un sitio en la SRAM; sin `AT`, solo están en la SRAM', async ({
  page,
}) => {
  const mesa = await abrir(page, 'la-caja');
  const [con, sin] = [mesa.locator('.banco__historia').first(), mesa.locator('.banco__historia').nth(1)];
  await alPaso(mesa, 2);
  await expect(pieza(pieza(con, 'objeto/caja-o'), 'trozo/caja-o/data')).toBeVisible();
  await alPaso(mesa, 3);
  await expect(pieza(memoria(con, 'flash'), 'trozo/caja-o/data')).toBeVisible();
  await expect(pieza(con, 'flash/data')).toContainText('LMA');
  await expect(pieza(con, 'sram/data')).toContainText('VMA');
  await expect(memoria(con, 'sram')).toContainText('sitio para 32 bytes');
  await expect(pieza(memoria(sin, 'sram'), 'trozo/caja-o/data')).toBeVisible();
  await expect(pieza(sin, 'flash/data')).toHaveCount(0);
});

test('el arranque copia la caja, y si la busca donde no es, copia otra cosa', async ({ page }) => {
  const mesa = await abrir(page, 'una-tabla-de-mas');
  await alPaso(mesa, 9);
  const caja = (cual: number): Promise<string[]> =>
    mesa.locator('.banco__historia').nth(cual).locator('.enlazado-caja [data-valor]').allTextContents();
  await expect.poll(() => caja(1)).toEqual(['0 →', '3 ←', '7 →', '9 ←']);
  // Ha copiado antes la tabla `paredes`, que son un 0 y un 9, y la última partícula se ha quedado fuera.
  expect(await caja(0)).toEqual(['0 +9', '0 →', '3 ←', '7 →']);
});

test('en un teléfono, lo que acaba de cambiar queda a la vista', async ({ page }) => {
  const mesa = await abrir(page, 'la-caja', 320, 568);
  const historia = mesa.locator('.banco__historia').first();
  const cambia = [
    [1, 'flash/vectores'],
    [2, 'trozo/caja-o/text'],
    [3, 'trozo/caja-o/data'],
    [4, 'trozo/main-o/bss'],
    [8, 'caja/3'],
    [9, 'huella'],
  ] as const;
  for (const [paso, id] of cambia) {
    await alPaso(mesa, paso);
    // La tira está debajo de las dos historias. Dentro del libro, cada una va en su página.
    await historia.evaluate((una) => {
      una.scrollIntoView({ block: 'start' });
    });
    await expect
      .poll(() => estaALaVista(pieza(historia, id)), { message: `paso ${String(paso)}` })
      .toBe(true);
  }
});

test('al tocar una pieza se abre su nota, y recorrer la tira no deja nada de otro paso', async ({ page }) => {
  const mesa = await abrir(page, 'no-cabe', 390, 844);
  await alPaso(mesa, 5);
  await expect(mesa.locator('.enlazado-sobra')).toHaveText('sobran 248 bytes');
  await pieza(mesa, 'sram/bss').click();
  await expect(mesa.locator('.nota')).toContainText('.bss');
  await page.keyboard.press('Escape');
  await expect(mesa.locator('.nota')).toHaveCount(0);

  const caja = await tira(mesa).boundingBox();
  if (caja === null) throw new Error('no se ve la tira');
  const y = caja.y + caja.height / 2;
  await page.mouse.move(caja.x + 4, y);
  await page.mouse.down();
  for (const parte of [0.4, 0.95, 0.2, 0.01]) {
    await page.mouse.move(caja.x + caja.width * parte, y, { steps: 4 });
  }
  await page.mouse.up();
  await tira(mesa).press('Home');
  await expect(mesa.locator('.enlazado-memoria .enlazado-trozo')).toHaveCount(0);
  await expect(mesa.locator('.enlazado-archivo .enlazado-trozo')).toHaveCount(9);
});

test('el guion de una historia se cambia sin tocar la otra', async ({ page }) => {
  const mesa = await abrir(page, 'la-caja');
  const [con, sin] = [mesa.locator('.banco__historia').first(), mesa.locator('.banco__historia').nth(1)];
  await alPaso(mesa, 0);
  await con.getByRole('button', { name: 'Cambiar' }).click();
  const editor = con.getByRole('textbox', { name: 'Guion de enlazado' });
  await editor.fill(SIN_AT);
  await con.getByRole('button', { name: 'Enlazar con este' }).click();
  await expect(editor).toHaveCount(0);
  await tira(mesa).press('End');
  await expect(pieza(con, 'flash/data')).toHaveCount(0);
  await expect(pieza(sin, 'flash/data')).toHaveCount(0);
});
