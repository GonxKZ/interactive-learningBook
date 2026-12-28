/** Los bytes de un valor en Chrome: se abre una pareja, se cambian sus bits y se leen con otro tipo. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { calentar } from '../laboratorio/calentar.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async ({ browser }) => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-bytes-de-un-valor/Vista.muestra.astro');
  await calentar(browser, sitio.url);
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`);
const valor = (donde: Locator, id: string): Locator => pieza(donde, id).locator('[data-valor]').first();

async function abrir(pagina: Page, escena: string, contestar = true): Promise<Locator> {
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: 1100, height: 900 });
  await pagina.goto(sitio?.url ?? '');
  const mesa = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await mesa.scrollIntoViewIfNeeded();
  await expect(mesa).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  const sinApostar = mesa.getByRole('button', { name: 'Prefiero mirar sin apostar' });
  if (contestar && (await sinApostar.isVisible())) await sinApostar.click();
  return mesa;
}
const adelante = (mesa: Locator): Promise<void> =>
  mesa.locator('.tira').getByRole('slider').press('ArrowRight');

test('hasta que se contesta la pregunta, `==` no dice nada', async ({ page }) => {
  const mesa = await abrir(page, 'dos-ceros', false);
  await expect(valor(mesa, 'igual')).toHaveText('…');
  await mesa.getByRole('button', { name: 'Prefiero mirar sin apostar' }).click();
  await expect(valor(mesa, 'igual')).toHaveText('1');
});

test('la lupa sigue a `memcmp`, y se abre donde se toca', async ({ page }) => {
  const mesa = await abrir(page, 'dos-ceros');
  await expect(pieza(mesa, 'a/0/7')).toBeVisible();
  await adelante(mesa);
  await expect(pieza(mesa, 'a/1/7')).toBeVisible();
  await expect(pieza(mesa, 'a/0/7')).toHaveCount(0);
  await pieza(mesa, 'b/7').click();
  await expect(mesa.locator('.nota')).toHaveCount(0);
  await expect(mesa.locator('.valor-papel')).toHaveText(['signo', 'exponente']);
  // Quien no ve el dibujo lo oye.
  await expect(mesa.locator('.valor-bytes').getByRole('status')).toHaveText(
    'Abierto el octavo byte, bit a bit',
  );
  // Al quitar el signo son el mismo cero, y se sigue viendo el bit que se ha tocado.
  await pieza(mesa, 'b/7/7').click();
  await expect(valor(mesa, 'b')).toHaveText('0');
  await expect(valor(mesa, 'b/7/7')).toHaveText('0');
  await expect(valor(mesa, 'memcmp')).toHaveText('ha mirado 0 de 8');
  await pieza(mesa, 'b/7').click();
  await expect(mesa.locator('.nota')).toContainText('Octavo byte de b');
});

test('el segundo byte del 1 cambia, y `memcmp` sigue sin mirarlo', async ({ page }) => {
  const mesa = await abrir(page, 'cual-es-mayor');
  await pieza(mesa, 'a/1').click();
  await pieza(mesa, 'a/1/0').click();
  await expect(valor(mesa, 'a')).toHaveText('257');
  await adelante(mesa);
  await expect(valor(mesa, 'memcmp')).toHaveText('mayor que 0');
  await expect(mesa.locator('.valor-repaso > span')).toHaveText(['>', '', '', '']);
});

test('con otro tipo los bytes son los mismos, y cambia hasta dónde llega el objeto', async ({ page }) => {
  const mesa = await abrir(page, 'otro-tipo');
  const bytes = (): Promise<string[]> => pieza(mesa, 'a').locator('.valor-byte').allTextContents();
  const antes = await bytes();
  await expect(valor(mesa, 'a')).toHaveText('1\u202f634\u202f361\u202f699');
  await mesa
    .getByRole('combobox', { name: 'Con qué tipo se leen los bytes' })
    .selectOption('struct particula');
  await expect.poll(bytes).toEqual(antes);
  await expect(valor(mesa, 'a')).toHaveText('color c, x 0');
  await expect(pieza(mesa, 'a').locator('small')).toHaveText(['color', 'relleno', 'x']);
  await expect(pieza(mesa, 'a/7')).toBeVisible();
  await mesa.getByRole('combobox').selectOption('bool');
  await expect(valor(mesa, 'a')).toHaveText('ningún valor');
  await expect(valor(mesa, 'igual')).toHaveText('sin respuesta');
  await expect(pieza(mesa, 'a/1')).toHaveCount(0);
});
