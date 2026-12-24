/** Las partículas en Chrome: el reparto llena sus sitios, los carriles suman y la escena libre cambia de celda. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-particulas-versiones/Vista.muestra.astro');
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

test('la primera de la celda 2 va al sitio 8', async ({ page }) => {
  const mesa = await abrir(page, 'la-rejilla');
  await expect(mesa.locator('.reparto-sitio[data-lleno]')).toHaveCount(0);
  await tira(mesa).press('End');
  await expect(mesa.locator('.reparto-sitio[data-lleno]')).toHaveCount(16);
  await expect(mesa.locator('[data-pieza="repartidas/sitio-8"] > b')).toHaveText('4');
});

test('con un hilo y con dos, cada una acaba en el mismo sitio', async ({ page }) => {
  const mesa = await abrir(page, 'dos-hilos');
  await tira(mesa).press('End');
  const sitios = await mesa.locator('.reparto-sitio > b').allTextContents();
  expect(sitios).toHaveLength(32);
  expect(sitios.slice(16)).toEqual(sitios.slice(0, 16));
});

test('en media página, el número de cada partícula cabe en su ficha', async ({ page }) => {
  const mesa = await abrir(page, 'dos-hilos');
  const seSalen = await mesa.locator('.versiones').evaluateAll((dibujos) =>
    dibujos.flatMap((dibujo) => {
      // Lo que mide cada historia con el libro abierto en una pantalla de 1366.
      dibujo.style.inlineSize = '215px';
      return [...dibujo.querySelectorAll('.reparto-ficha')].flatMap((ficha) => {
        const [fuera, numero] = [ficha, ficha.querySelector('b')].map((una) => una?.getBoundingClientRect());
        if (fuera === undefined || numero === undefined) return ['no hay número'];
        return numero.left < fuera.left + 1 || numero.right > fuera.right - 1 ? [ficha.textContent] : [];
      });
    }),
  );
  expect(seSalen).toEqual([]);
});

test('un carril dice qué le ha pasado', async ({ page }) => {
  const mesa = await abrir(page, 'dieciseis-carriles');
  await tira(mesa).press('ArrowRight');
  await expect(mesa.locator('.carriles-carril[data-como="vacio"]')).toHaveCount(13);
  await mesa.locator('[data-pieza="registro/carril-15"]').click();
  await expect(mesa.locator('.nota')).toContainText('vacío');
});

test('en la escena libre se cambia de celda, también en un teléfono', async ({ page }) => {
  const mesa = await abrir(page, 'libre', 390, 844);
  await expect(mesa.locator('.carriles-celda[data-mira]').first()).toBeAttached();
  await mesa.getByRole('slider', { name: /La celda/u }).fill('8');
  await expect(mesa.locator('.carriles-celda[data-mira]')).toHaveCount(4);
  const sobra = await mesa
    .locator('.versiones')
    .first()
    .evaluate((caja) => caja.scrollWidth - caja.clientWidth);
  expect(sobra).toBeLessThanOrEqual(0);
});
