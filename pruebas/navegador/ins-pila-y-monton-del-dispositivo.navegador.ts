/** La pila y el montón de la GPU en Chrome: el marco que no cabe, el tercer kernel y los límites que mueve el lector. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';
import { historia } from '../laboratorio/vista-viva.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-pila-y-monton-del-dispositivo/Vista.muestra.astro');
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

test('las pilas se apartan antes de empezar, y la llamada 32 no cabe', async ({ page }) => {
  const mesa = await abrir(page, 'treinta-y-dos-marcos');
  await expect(valor(mesa, 'tarjeta/pilas')).toHaveText('0 bytes');
  await tira(mesa).press('ArrowRight');
  await expect(valor(mesa, 'tarjeta/pilas')).toHaveText('54 MiB');
  await expect(valor(mesa, 'hilo/marcos')).toHaveText('0 × 32 bytes');
  await expect(pieza(mesa, 'hilo/no-cabe')).toHaveCount(0);
  await tira(mesa).press('End');
  await expect(valor(mesa, 'hilo/marcos')).toHaveText('31 × 32 bytes');
  await expect(valor(mesa, 'hilo/no-cabe')).toHaveText('el 32');
});

test('volver atrás se lleva el marco que se salía', async ({ page }) => {
  const mesa = await abrir(page, 'treinta-y-dos-marcos');
  await tira(mesa).press('End');
  await expect(mesa.locator('.reparto__sobra')).toHaveCount(1);
  await tira(mesa).press('ArrowLeft');
  await expect(mesa.locator('.reparto__sobra')).toHaveCount(0);
  await tira(mesa).press('Home');
  await expect(mesa.locator('.reparto__marcos')).toHaveCount(0);
});

test('sin soltar, el tercer kernel se queda sin nada, y soltando no', async ({ page }) => {
  const mesa = await abrir(page, 'soltar-o-no');
  for (const _ of [1, 2, 3]) await tira(mesa).press('ArrowRight');
  await expect(valor(historia(mesa, 0), 'monton/kernel-3')).toHaveText('ninguno');
  await expect(valor(historia(mesa, 0), 'monton/hueco')).toHaveText('0 bytes');
  await expect(valor(historia(mesa, 1), 'monton/kernel-3')).toHaveText('todos');
  await expect(valor(historia(mesa, 1), 'monton/hueco')).toHaveText('64 MiB');
});

test('con más pila cabe la llamada 32, y se aparta más en la tarjeta', async ({ page }) => {
  const mesa = await abrir(page, 'treinta-y-dos-marcos', 390, 844);
  const pila = mesa.getByRole('slider', { name: 'Pila de cada hilo' });
  await pila.press('ArrowRight');
  await tira(mesa).press('End');
  await expect(valor(mesa, 'tarjeta/pilas')).toHaveText('108 MiB');
  await expect(valor(mesa, 'hilo/marcos')).toHaveText('32 × 32 bytes');
  await expect(pieza(mesa, 'hilo/no-cabe')).toHaveCount(0);
});

test('al tocar un renglón se abre su nota', async ({ page }) => {
  const mesa = await abrir(page, 'treinta-y-dos-marcos');
  await tira(mesa).press('End');
  await pieza(mesa, 'hilo/no-cabe').click();
  await expect(mesa.locator('.nota')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(mesa.locator('.nota')).toHaveCount(0);
});
