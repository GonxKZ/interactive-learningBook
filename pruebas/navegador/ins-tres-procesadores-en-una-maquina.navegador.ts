/** La suma por subgrupos en Chrome: lo que se pinta, lo que se pierde y los ajustes, también en un teléfono. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  sitio = await servirMuestra(
    '/src/ui/instrumentos/ins-tres-procesadores-en-una-maquina/Vista.muestra.astro',
  );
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

test('en la RTX llegan todos los números, y en la Radeon, la mitad', async ({ page }) => {
  const mesa = await abrir(page, 'dos-gpu');
  await expect(mesa.locator('.filas-hilo[data-perdido]')).toHaveCount(0);
  await tira(mesa).press('End');
  await expect(mesa.locator('.filas-total > b')).toHaveText(['64 de 64', '32 de 64']);
  await expect(mesa.locator('.filas-hilo[data-perdido]')).toHaveCount(32);
});

test('una distancia que no encuentra a nadie se tacha cuando se ha visto', async ({ page }) => {
  const mesa = await abrir(page, 'en-la-cpu');
  const tachadas = mesa.locator('.filas-bucle > [data-en-vano]');
  await expect(tachadas).toHaveCount(0);
  await tira(mesa).press('ArrowRight');
  await expect(tachadas).toHaveText(['16']);
  await mesa.locator('[data-pieza="hilo-5"]').click();
  await expect(mesa.locator('.nota')).toContainText('Ha pedido lo que lleva el 17, que no existe');
});

for (const [ancho, alto] of [
  [390, 844],
  [320, 640],
  [1366, 768],
] as const)
  test(`las casillas miden lo que un dedo a ${String(ancho)} px, con cualquier subgrupo`, async ({
    page,
  }) => {
    const mesa = await abrir(page, 'libre', ancho, alto);
    for (const hilos of ['4', '8', '16', '32', '64']) {
      await mesa.getByRole('radio', { name: hilos, exact: true }).check();
      await expect(mesa.locator('.filas-subgrupo')).toHaveCount(64 / Number(hilos));
      const lados = await mesa.locator('.filas-hilo').evaluateAll((casillas) =>
        casillas.flatMap((casilla) => {
          const { width, height } = casilla.getBoundingClientRect();
          return [width, height];
        }),
      );
      expect(Math.min(...lados)).toBeGreaterThanOrEqual(24);
    }
  });

test('preguntando cuántos son, llegan todos', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await mesa.getByRole('radio', { name: '64', exact: true }).check();
  await tira(mesa).press('End');
  await expect(mesa.locator('.filas-total > b')).toHaveText('32 de 64');
  await mesa.getByRole('radio', { name: 'En la mitad de los que haya' }).check();
  await tira(mesa).press('End');
  await expect(mesa.locator('.filas-total > b')).toHaveText('64 de 64');
});
