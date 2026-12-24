/** El bucle en Chrome: se lee, se escribe, se señalan los que salen mal y se puede cambiar la distancia. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-vectorizador/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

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

test('con dos carriles sale bien, y con cuatro no', async ({ page }) => {
  const mesa = await abrir(page, 'tres-atras');
  await expect(mesa.locator('.vector-sitio[data-mal]')).toHaveCount(0);
  await tira(mesa).press('End');
  await expect(mesa.locator('.vector-mal > b')).toHaveText(['0', '6']);
});

test('se ve el que se lee antes de tiempo, y su nota lo cuenta', async ({ page }) => {
  const mesa = await abrir(page, 'siete-atras');
  await tira(mesa).press('ArrowRight');
  await expect(mesa.locator('.vector-sitio[data-lee="pronto"]')).toHaveCount(1);
  await mesa.locator('.vector-carril[data-pronto]').click();
  await expect(mesa.locator('.nota')).toContainText('antes de que lo escriba el carril 0');
});

test('en la escena libre se cambia la distancia, también en un teléfono', async ({ page }) => {
  const mesa = await abrir(page, 'libre', 390, 844);
  await mesa.getByRole('slider', { name: /De dónde lee/u }).fill('-2');
  await expect(mesa.locator('.vector-bucle > code')).toHaveText('a[i] = a[i + 2] + 1');
  const sobra = await mesa
    .locator('.vector')
    .first()
    .evaluate((caja) => caja.scrollWidth - caja.clientWidth);
  expect(sobra).toBeLessThanOrEqual(0);
});
