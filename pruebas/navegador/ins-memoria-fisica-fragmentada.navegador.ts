/** La memoria con huecos en Chrome: los bloques, lo que mueve la compactación, lo que pide el lector y las notas. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';
import { historia } from '../laboratorio/vista-viva.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-memoria-fisica-fragmentada/Vista.muestra.astro');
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

const enormes = (mesa: Locator): Locator => mesa.locator('.marcos__cajon[data-forma="enorme"]');

test('la misma memoria libre da una página enorme o dieciséis pequeñas según dónde estén los huecos', async ({
  page,
}) => {
  const mesa = await abrir(page, 'hay-sitio-y-no-cabe');
  await tira(mesa).press('End');
  await expect(valor(historia(mesa, 0), 'proceso')).toHaveText('16 marcos, usa 16, 16 fallos');
  await expect(valor(historia(mesa, 1), 'proceso')).toHaveText('16 marcos, usa 16, 1 fallo');
  await expect(enormes(historia(mesa, 0))).toHaveCount(0);
  await expect(enormes(historia(mesa, 1))).toHaveCount(1);
});

test('la compactación deja la página en el hueco que estaba señalado', async ({ page }) => {
  const mesa = await abrir(page, 'compactar');
  const lleva = mesa.locator('.marcos__marco[data-busca="pagina"] > [data-pieza]');
  const hueco = mesa.locator('.marcos__marco[data-busca="hueco"]');
  const [pagina, marco] = [await lleva.getAttribute('data-pieza'), await hueco.getAttribute('data-pieza')];
  await tira(mesa).press('ArrowRight');
  await expect(pieza(pieza(mesa, marco ?? ''), pagina ?? '')).toBeVisible();
  await tira(mesa).press('End');
  await expect(enormes(mesa)).toHaveCount(1);
});

test('ir y volver por la tira no deja nada de otro paso', async ({ page }) => {
  const mesa = await abrir(page, 'reservar-o-adelantarse');
  const primera = historia(mesa, 0);
  await tira(mesa).press('End');
  await expect(primera.locator('.marcos__ficha')).toHaveCount(19);
  await tira(mesa).press('Home');
  await expect(primera.locator('.marcos__ficha')).toHaveCount(0);
  await expect(primera.locator('.marcos__cajon[data-entero]')).toHaveCount(3);
});

test('al tocar una página se abre su nota', async ({ page }) => {
  const mesa = await abrir(page, 'una-pagina-que-no-se-mueve');
  await pieza(mesa, 'sistema-1').click();
  await expect(mesa.locator('.nota')).toContainText('no se puede mover');
  await page.keyboard.press('Escape');
  await expect(mesa.locator('.nota')).toHaveCount(0);
});

test('el lector escribe, suelta y pone páginas en los marcos, también en un teléfono', async ({ page }) => {
  const mesa = await abrir(page, 'libre', 390, 844);
  await mesa.getByRole('button', { name: 'escribe en A0' }).click();
  await expect(enormes(mesa)).toHaveCount(1);
  await mesa.getByRole('slider', { name: 'Qué página del proceso' }).press('ArrowRight');
  await mesa.getByRole('button', { name: 'escribe en A1' }).click();
  await expect(valor(mesa, 'proceso')).toHaveText('16 marcos, usa 2, 1 fallo');
  // Soltar una página parte la enorme.
  await mesa.getByRole('button', { name: 'suelta A1' }).click();
  await expect(enormes(mesa)).toHaveCount(0);

  await mesa.getByRole('button', { name: 'de otro' }).click();
  await pieza(mesa, 'marco-16').click();
  await expect(pieza(mesa, 'marco-16').locator('[data-de="otro"]')).toHaveCount(1);
  // Mientras se ponen páginas, tocar un marco no abre su nota. Al dejar de ponerlas, sí.
  await expect(mesa.locator('.nota')).toHaveCount(0);
  await mesa.getByRole('button', { name: 'ninguna' }).click();
  await pieza(mesa, 'marco-16').press('Enter');
  await expect(pieza(mesa, 'marco-16').locator('[data-de="otro"]')).toHaveCount(0);
  await mesa.getByRole('button', { name: 'ninguna' }).click();
  await pieza(mesa, 'marco-16').click();
  await expect(mesa.locator('.nota')).toContainText('Marco 16');
});
