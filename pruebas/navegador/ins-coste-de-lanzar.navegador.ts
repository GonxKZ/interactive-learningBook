/** El coste de lanzar en Chrome: se avanza, se hace fallar una llamada y se aleja el fallo. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { calentar } from '../laboratorio/calentar.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async ({ browser }) => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-coste-de-lanzar/Vista.muestra.astro');
  await calentar(browser, sitio.url);
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`).first();
const tira = (mesa: Locator): Locator => mesa.getByRole('slider', { name: 'La tira del tiempo' });

async function abrir(pagina: Page, escena: string, ancho = 1100, alto = 900): Promise<Locator> {
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.goto(sitio?.url ?? '');
  const mesa = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await mesa.scrollIntoViewIfNeeded();
  await expect(mesa).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  const mirar = mesa.getByText('Prefiero mirar sin apostar');
  if (await mirar.isVisible()) await mirar.click();
  return mesa;
}

const ventaja = (mesa: Locator): Locator => pieza(mesa, 'ventaja').locator('[data-valor]');
const precio = (mesa: Locator, id: string): Locator => pieza(mesa, id).locator('[data-valor]');

test('cien llamadas que van bien suben la ventaja, y una que falla se lleva mucho más', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await expect(ventaja(mesa)).toHaveText('0');
  await tira(mesa).press('ArrowRight');
  const trasCien = Number(((await ventaja(mesa).textContent()) ?? '').replaceAll(/\s/gu, ''));
  expect(trasCien).toBeGreaterThan(0);
  await mesa.getByRole('button', { name: 'Que falle la siguiente' }).click();
  await expect(mesa.locator('.coste-dicho')).toContainText('101 llamadas, 1 fallo');
  await expect(ventaja(mesa)).toHaveText(/^−/u);
});

test('si el fallo está más lejos, lanzar cuesta más y los códigos también', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  const niveles = mesa.getByRole('slider', { name: 'A cuántos niveles está el fallo' });
  await niveles.fill('1');
  await expect(precio(mesa, 'excepcion/mal')).toHaveText('14\u202f948');
  await expect(precio(mesa, 'codigo/bien')).toHaveText('41');
  await niveles.fill('16');
  await expect(precio(mesa, 'excepcion/mal')).toHaveText('50\u202f873');
  await expect(precio(mesa, 'codigo/bien')).toHaveText('251');
});

test('al tocar un precio sale su nota', async ({ page }) => {
  const mesa = await abrir(page, 'una-de-cada-mil', 390);
  await pieza(mesa, 'excepcion/mal').click();
  await expect(mesa.locator('.nota')).toContainText('22\u202f133');
});
