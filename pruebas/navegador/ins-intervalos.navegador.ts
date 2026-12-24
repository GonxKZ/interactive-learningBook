/** La regla de los intervalos en Chrome: se arrastra para preguntar, y con el teclado se llega a lo mismo. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { fallosDeAccesibilidad } from '../laboratorio/accesibilidad.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-intervalos/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});
test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 560, height: 900 } });

async function abrir(pagina: Page, escena = 'libre'): Promise<Locator> {
  await pagina.goto(sitio?.url ?? '');
  const suya = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await suya.scrollIntoViewIfNeeded();
  await expect(suya).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  return suya;
}

const regla = (donde: Locator): Locator => donde.getByRole('slider', { name: 'la pregunta' });
const pregunta = (donde: Locator): Locator => donde.locator('[data-pieza="tarea"]');

/** El centro de la columna de un sitio, en la ventana. */
async function encimaDe(donde: Locator, sitioDeLaRegla: number): Promise<readonly [number, number]> {
  const caja = await regla(donde).boundingBox();
  if (caja === null) throw new Error('no se ve la regla');
  return [caja.x + (caja.width * (sitioDeLaRegla - 0.5)) / 16, caja.y + caja.height / 2];
}

test('al arrastrar de un sitio a otro se pregunta por lo que hay en medio', async ({ page }) => {
  const banco = await abrir(page);
  await page.mouse.move(...(await encimaDe(banco, 13)));
  await page.mouse.down();
  await page.mouse.move(...(await encimaDe(banco, 8)), { steps: 3 });
  await expect(regla(banco).locator('[data-marca="dentro"]')).toHaveCount(6);
  await page.mouse.move(...(await encimaDe(banco, 3)), { steps: 3 });
  await page.mouse.up();
  await expect(pregunta(banco)).toContainText('del 3.º al 13.º, 57');
  await expect(banco.locator('.nota')).toHaveCount(0);
});

test('la pinza está puesta desde el principio, y al tirar de una punta la otra no se mueve', async ({
  page,
}) => {
  const banco = await abrir(page);
  await expect(regla(banco).locator('[data-marca="espera"]')).toHaveCount(7);
  await page.mouse.move(...(await encimaDe(banco, 12)));
  await page.mouse.down();
  await page.mouse.move(...(await encimaDe(banco, 15)), { steps: 3 });
  await page.mouse.up();
  await expect(pregunta(banco)).toContainText('del 6.º al 15.º, 64');
});

test('con uno ya marcado, al arrastrar cuenta el sitio en el que baja el dedo', async ({ page }) => {
  const banco = await abrir(page);
  await page.mouse.click(...(await encimaDe(banco, 9)));
  await expect(pregunta(banco)).toContainText('desde el 9.º');
  await page.mouse.move(...(await encimaDe(banco, 3)));
  await page.mouse.down();
  await page.mouse.move(...(await encimaDe(banco, 13)), { steps: 4 });
  await page.mouse.up();
  await expect(pregunta(banco)).toContainText('del 3.º al 13.º, 57');
});

test('con dos toques se pregunta igual, y con uno se puede cambiar el número', async ({ page }) => {
  const banco = await abrir(page);
  await page.mouse.click(...(await encimaDe(banco, 9)));
  await expect(pregunta(banco)).toContainText('desde el 9.º');
  await expect(banco.getByRole('button', { name: 'El 9.º pasa a valer 6' })).toBeVisible();
  await page.mouse.click(...(await encimaDe(banco, 16)));
  await expect(pregunta(banco)).toContainText('del 9.º al 16.º, 49');
});

test('con el teclado, las flechas y dos veces Intro', async ({ page }) => {
  const banco = await abrir(page);
  const cursor = regla(banco).locator('[data-cursor]');
  await regla(banco).focus();
  await expect(cursor).toHaveText('1');
  for (const tecla of ['Home', 'ArrowRight', 'ArrowRight']) await page.keyboard.press(tecla);
  await expect(cursor).toHaveText('3');
  for (const tecla of ['Enter', 'End', 'ArrowLeft']) await page.keyboard.press(tecla);
  // Antes de preguntar ya se ve hasta dónde llega.
  await expect(cursor).toHaveText('15');
  await expect(regla(banco).locator('[data-marca="dentro"]')).toHaveCount(13);
  await page.keyboard.press('Enter');
  await expect(pregunta(banco)).toContainText('del 3.º al 15.º, 73');
  await expect(regla(banco)).toHaveAttribute('aria-valuetext', 'El 15.º');
  expect(await fallosDeAccesibilidad(page, 'estratos-banco[data-escena="libre"]')).toEqual([]);
});
