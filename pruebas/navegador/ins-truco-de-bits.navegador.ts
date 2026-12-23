/** Los trucos en Chrome: los renglones se escriben, los bits que cambian se señalan y se puede poner otra palabra. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-truco-de-bits/Vista.muestra.astro');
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

test('el 64 se queda en 64, y cada paso escribe un renglón', async ({ page }) => {
  const mesa = await abrir(page, 'siguiente-potencia');
  await expect(mesa.locator('.truco-renglon')).toHaveCount(8);
  await expect(mesa.locator('.truco-renglon[data-falta]')).toHaveCount(7);
  await tira(mesa).press('ArrowRight');
  await expect(mesa.locator('.truco-renglon[data-falta]')).toHaveCount(6);
  await expect(mesa.locator('[data-pieza="renglon-1"] i[data-cambia]')).toHaveCount(7);
  await tira(mesa).press('End');
  await expect(mesa.locator('.truco-respuesta > b')).toHaveText('64');
});

test('la fórmula sin el no marca los dos bytes de la eñe', async ({ page }) => {
  const mesa = await abrir(page, 'un-byte-a-cero');
  await tira(mesa).press('End');
  await expect(mesa.locator('.truco-respuesta > b')).toHaveText(['ningún byte marcado', 'marcados: 1 y 2']);
});

test('un byte abre su nota', async ({ page }) => {
  const mesa = await abrir(page, 'la-marca-de-mas');
  await tira(mesa).press('ArrowRight');
  await expect(mesa.locator('.truco-byte[data-pide]')).toHaveCount(2);
  await mesa.locator('[data-pieza="renglon-1/byte-1"]').click();
  await expect(mesa.locator('.nota')).toContainText('11111111');
});

test('con otra palabra se empieza otra vez, también en un teléfono', async ({ page }) => {
  const mesa = await abrir(page, 'libre', 390, 844);
  await mesa.getByRole('textbox', { name: /La palabra/u }).fill('b40');
  await mesa.getByRole('button', { name: 'Empezar con esto' }).click();
  await expect(mesa.locator('[data-pieza="palabra"] .truco-hexadecimal')).toHaveText('00000b40');
  await tira(mesa).press('End');
  await expect(mesa.locator('.truco-respuesta > b')).toHaveText('4096');
  const sobra = await mesa
    .locator('.truco')
    .first()
    .evaluate((caja) => caja.scrollWidth - caja.clientWidth);
  expect(sobra).toBeLessThanOrEqual(0);
});
