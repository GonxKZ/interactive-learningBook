/** Las tres maneras de guardar las mismas figuras, en Chrome: lo que viajan y lo que fallan según el orden. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { calentar } from '../laboratorio/calentar.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async ({ browser }) => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-tres-polimorfismos-medidos/Vista.muestra.astro');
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

const cuenta = (mesa: Locator): Promise<string[]> =>
  mesa
    .locator('[data-valor]')
    .filter({ hasText: /viajes?/u })
    .allTextContents();

test('ordenar la lista quita los fallos, y a la virtual le cuesta más viajes', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await mesa.getByRole('radio', { name: 'Como llegaron', exact: true }).check();
  await tira(mesa).press('End');
  await expect
    .poll(() => cuenta(mesa))
    .toEqual(['15 viajes y 16 fallos', '9 viajes y 16 fallos', '5 viajes y 0 fallos']);
  await mesa.getByRole('radio', { name: 'La lista ordenada', exact: true }).check();
  await tira(mesa).press('End');
  await expect
    .poll(() => cuenta(mesa))
    .toEqual(['22 viajes y 3 fallos', '9 viajes y 3 fallos', '5 viajes y 0 fallos']);
  await mesa.getByRole('radio', { name: 'Pedidas en orden', exact: true }).check();
  await tira(mesa).press('End');
  await expect
    .poll(() => cuenta(mesa))
    .toEqual(['15 viajes y 3 fallos', '9 viajes y 3 fallos', '5 viajes y 0 fallos']);
});

test('con una caché en la que cabe todo, el orden de la lista ya no cuesta viajes', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await mesa.getByRole('radio', { name: 'La lista ordenada', exact: true }).check();
  await mesa.getByRole('radio', { name: '16', exact: true }).check();
  await tira(mesa).press('End');
  await expect.poll(async () => (await cuenta(mesa))[0]).toBe('15 viajes y 3 fallos');
});

test('en un teléfono se toca una línea y dice qué hay en ella', async ({ page }) => {
  const mesa = await abrir(page, 'como-llegaron', 390);
  await tira(mesa).press('ArrowRight');
  await mesa.locator('[data-pieza*="linea-"]').first().click();
  await expect(mesa.locator('.nota')).toBeVisible();
});
