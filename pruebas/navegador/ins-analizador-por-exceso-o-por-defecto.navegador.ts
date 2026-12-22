/** Las doce fichas en Chrome: se coge una, se lee su código, el analizador le pone el sello y la balanza lo apunta. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { altosDeLaHistoria, limitarElAlto } from '../laboratorio/alto.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra(
    '/src/ui/instrumentos/ins-analizador-por-exceso-o-por-defecto/Vista.muestra.astro',
  );
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

async function abrir(pagina: Page, ancho = 1024): Promise<Locator> {
  await pagina.setViewportSize({ width: ancho, height: 900 });
  await pagina.goto(sitio?.url ?? '');
  const suya = pagina.locator('estratos-banco');
  await suya.scrollIntoViewIfNeeded();
  await expect(suya).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  return suya;
}
const ficha = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="funcion-${id}"]`);
const balanza = (donde: Locator): Locator => donde.locator('[data-pieza="cuenta"]');

test('se coge una función, se lee y el analizador la sella', async ({ page }) => {
  const mesa = await abrir(page);
  await expect(ficha(mesa, 'puntos')).toContainText('sin leer');
  await ficha(mesa, 'puntos').click();
  await expect(mesa.locator('.analizador__codigo')).toContainText('int puntos(int goles) {');
  await mesa.getByRole('button', { name: /lea puntos$/u }).click();
  await expect(ficha(mesa, 'puntos')).toContainText('calla');
  await expect(ficha(mesa, 'puntos')).toContainText('y está bien');
  // Ya está leída.
  await expect(mesa.getByRole('button', { name: /lea puntos$/u })).toHaveCount(0);
});

test('con las doce leídas, la balanza cae hacia el lado por el que se equivoca', async ({ page }) => {
  const mesa = await abrir(page);
  await mesa.getByRole('slider').focus();
  await page.keyboard.press('End');
  await expect(mesa.getByText('sin leer')).toHaveCount(0);
  // Contar todos los caminos aproxima por exceso.
  await expect(balanza(mesa)).toContainText('0 falsos negativos');
  const [exceso, defecto] = ['exceso', 'defecto'].map((lado) =>
    mesa.locator(`[data-lado="${lado}"] [data-llena]`),
  );
  await expect(defecto ?? mesa).toHaveCount(0);
  const deMas = await mesa.locator('[data-clase="falso-positivo"]').count();
  expect(deMas).toBeGreaterThan(0);
  await expect(exceso ?? mesa).toHaveCount(deMas);
});

test.describe('con el dedo', () => {
  test.use({ hasTouch: true });

  test('tocar una ficha enseña su código y su nota', async ({ page }) => {
    const mesa = await abrir(page, 390);
    await ficha(mesa, 'tarifa').scrollIntoViewIfNeeded();
    const caja = await ficha(mesa, 'tarifa').boundingBox();
    if (caja === null) throw new Error('no se ve');
    await page.touchscreen.tap(caja.x + caja.width / 2, caja.y + caja.height / 2);
    await expect(mesa.locator('.analizador__codigo')).toContainText('int tarifa(int dia, int hora) {');
    await expect(mesa.locator('.nota')).toContainText('tarifa');
  });
});

for (const ancho of [320, 390, 768, 1440]) {
  test(`a ${ancho} píxeles nada se sale`, async ({ page }) => {
    const mesa = await abrir(page, ancho);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    ).toBe(0);
    const salidas = await mesa
      .locator('.analizador__ficha, .analizador__lado')
      .evaluateAll((todas) => todas.filter((una) => una.scrollWidth > una.clientWidth + 1).length);
    expect(salidas).toBe(0);
  });
}

for (const tema of ['light', 'dark'] as const) {
  test(`es accesible con el tema ${tema === 'light' ? 'claro' : 'oscuro'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    const mesa = await abrir(page);
    await mesa.getByRole('slider').focus();
    await page.keyboard.press('End');
    const { violations } = await new AxeBuilder({ page }).include('main').analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([]);
  });
}

// Los huecos que deja una página: un teléfono pequeño, uno normal y media página de un libro abierto a 1366 × 768.
for (const [ancho, alto] of [
  [320, 280],
  [390, 555],
  [520, 278],
] as const) {
  test(`en ${ancho} píxeles no pasa de ${alto} de alto ni cambia al avanzar`, async ({ page }) => {
    const mesa = await abrir(page, ancho);
    await limitarElAlto(page, alto);
    const altos = await altosDeLaHistoria(page, mesa);
    expect(altos).toHaveLength(1);
    expect(altos[0]).toBeLessThanOrEqual(alto + 1);
  });
}
