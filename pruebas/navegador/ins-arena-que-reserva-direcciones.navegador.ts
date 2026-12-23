/** La arena en Chrome: los marcos que caen, la marca, lo que pide el lector y las notas. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';
import { historia } from '../laboratorio/vista-viva.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-arena-que-reserva-direcciones/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`).first();
const valor = (donde: Locator, id: string): Locator => pieza(donde, id).locator('[data-valor]').first();
const tira = (donde: Locator): Locator => donde.locator('.tira').getByRole('slider');

/** Una escena despierta, sin apuesta y al principio de su tira. */
async function abrir(pagina: Page, escena: string, ancho = 1100, alto = 900): Promise<Locator> {
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.goto(sitio?.url ?? '');
  const suya = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await suya.scrollIntoViewIfNeeded();
  await expect(suya).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  const sinApostar = suya.getByRole('button', { name: 'Prefiero mirar sin apostar' });
  if (await sinApostar.isVisible()) await sinApostar.click();
  await tira(suya).press('Home');
  return suya;
}

/** Pasa la mano por toda la tira, adelante y atrás, y la suelta a la mitad. */
async function arrastrar(pagina: Page, mesa: Locator): Promise<void> {
  const caja = await tira(mesa).boundingBox();
  if (caja === null) throw new Error('no se ve la tira');
  const y = caja.y + caja.height / 2;
  await pagina.mouse.move(caja.x + 4, y);
  await pagina.mouse.down();
  for (const parte of [0.3, 0.9, 0.2, 1, 0.5])
    await pagina.mouse.move(caja.x + caja.width * parte, y, { steps: 4 });
  await pagina.mouse.up();
}

/** La nota se abre en la misma página y sin tapar lo que se ha tocado. */
async function abreSuNota(pagina: Page, mesa: Locator, id: string, dice: string): Promise<void> {
  const suya = pieza(mesa, id);
  await suya.click();
  const nota = mesa.locator('.nota');
  await expect(nota).toBeVisible();
  await expect(nota).toContainText(dice);
  await pagina.keyboard.press('Escape');
  await expect(nota).toHaveCount(0);
}

const conMarco = (mesa: Locator): Locator => mesa.locator('.arena__pagina[data-con-marco]');
const abiertos = (mesa: Locator): Locator => mesa.locator('.arena__tramo[data-abierto]');

test('pedir compromete un tramo y no gasta ni un marco hasta que se escribe', async ({ page }) => {
  const mesa = await abrir(page, 'avanza-sin-gastar');
  const [sinTocar, escrita] = [historia(mesa, 0), historia(mesa, 1)];
  await tira(mesa).press('ArrowRight');
  await expect(abiertos(sinTocar)).toHaveCount(1);
  await expect(conMarco(sinTocar)).toHaveCount(0);
  await tira(mesa).press('ArrowRight');
  await expect(conMarco(sinTocar)).toHaveCount(1);
  await tira(mesa).press('End');
  for (const una of [sinTocar, escrita]) await expect(abiertos(una)).toHaveCount(9);
  await expect(conMarco(sinTocar)).toHaveCount(2);
  expect(await conMarco(escrita).count()).toBeGreaterThan(128);
});

test('al vaciar, el avance vuelve a cero y los marcos se quedan', async ({ page }) => {
  const mesa = await abrir(page, 'vaciar-no-entrega');
  for (const _ of [1, 2]) await tira(mesa).press('ArrowRight');
  const marcos = await conMarco(mesa).count();
  expect(marcos).toBe(50);
  await tira(mesa).press('ArrowRight');
  await expect(valor(mesa, 'avance')).toHaveText(/^0/u);
  await expect(conMarco(mesa)).toHaveCount(marcos);
  await expect(mesa.locator('.arena__objeto')).toHaveCount(0);
});

test('arrastrar la tira arriba y abajo no deja nada de otro paso', async ({ page }) => {
  const mesa = await abrir(page, 'volver-a-una-marca');
  await arrastrar(page, mesa);
  await tira(mesa).press('End');
  await expect(mesa.locator('.arena__objeto')).toHaveCount(2);
  await expect(valor(mesa, 'marca')).toHaveText('–');
  await tira(mesa).press('Home');
  for (const _ of [1, 2]) await tira(mesa).press('ArrowRight');
  await expect(valor(mesa, 'marca')).toHaveText('208');
  await tira(mesa).press('Home');
  await expect(mesa.locator('.arena__objeto')).toHaveCount(0);
  await expect(conMarco(mesa)).toHaveCount(0);
});

test('al tocar un objeto se abre su nota y se señalan las páginas en las que está', async ({ page }) => {
  const mesa = await abrir(page, 'avanza-sin-gastar');
  await tira(mesa).press('End');
  await abreSuNota(page, mesa, 'objeto-b', '5000');
  await pieza(mesa, 'objeto-b').click();
  await expect(historia(mesa, 0).locator('.arena__pagina[data-suya]')).toHaveCount(2);
});

test('el lector pide, escribe y vacía, también en un teléfono', async ({ page }) => {
  const mesa = await abrir(page, 'libre', 390, 844);
  await mesa.getByRole('button', { name: 'Pide 5000 bytes' }).click();
  await expect(mesa.locator('.arena__objeto')).toHaveCount(1);
  await mesa.getByRole('button', { name: 'escribe a' }).click();
  await expect(conMarco(mesa)).toHaveCount(2);
  await mesa.getByRole('button', { name: 'vacía' }).click();
  await expect(mesa.locator('.arena__objeto')).toHaveCount(0);
  await expect(conMarco(mesa)).toHaveCount(2);
  await mesa.getByRole('button', { name: 'entrega' }).click();
  await expect(conMarco(mesa)).toHaveCount(0);
});
