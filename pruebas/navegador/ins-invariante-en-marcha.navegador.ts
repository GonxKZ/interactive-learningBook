/** El bucle de Euclides en Chrome: el suelo que se corta con las tijeras y el bucle vigilado. */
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
  sitio = await servirMuestra('/src/ui/instrumentos/ins-invariante-en-marcha/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

async function abrir(pagina: Page, escena: string, ancho = 1024): Promise<Locator> {
  await pagina.setViewportSize({ width: ancho, height: 900 });
  await pagina.goto(sitio?.url ?? '');
  const suya = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await suya.scrollIntoViewIfNeeded();
  await expect(suya).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  return suya;
}
const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`);

test('las tijeras cortan el suelo vuelta a vuelta, hasta la baldosa de 21', async ({ page }) => {
  const suelo = await abrir(page, 'el-suelo');
  const cuentas = ['1071 = 2 × 462 + 147', '462 = 3 × 147 + 21', '147 = 7 × 21 + 0'];
  for (const [lugar, lado] of [462, 147, 21].entries()) {
    await suelo.getByRole('button', { name: `Corta los cuadrados de ${lado}` }).click();
    await expect(pieza(suelo, `suelo/corte-${lugar + 1}`)).toHaveText(String(lado));
    await expect(pieza(suelo, `vueltas/vuelta-${lugar + 1}`)).toHaveText(cuentas[lugar] ?? '');
  }
  await expect(suelo.locator('.bucle__alPie')).toContainText('La baldosa más grande mide 21 cm');
  await expect(suelo.locator('.bucle__cortar')).toHaveCount(0);
});

test('los cuadrados se dibujan a escala', async ({ page }) => {
  const suelo = await abrir(page, 'el-suelo');
  await suelo.getByRole('button', { name: 'Corta los cuadrados de 462' }).click();
  await expect(pieza(suelo, 'suelo/corte-1')).toBeVisible();
  const [entero, corte] = await Promise.all([
    suelo.locator('.bucle__suelo').boundingBox(),
    pieza(suelo, 'suelo/corte-1').boundingBox(),
  ]);
  expect((entero?.width ?? 0) / (entero?.height ?? 1)).toBeCloseTo(1071 / 462, 1);
  expect((corte?.width ?? 0) / (entero?.width ?? 1)).toBeCloseTo(924 / 1071, 2);
});

test('el bucle vigilado apunta en cada vuelta el invariante y lo que baja', async ({ page }) => {
  const bucle = await abrir(page, 'tres-vueltas');
  for (const vuelta of [1, 2, 3]) {
    await bucle.getByRole('button', { name: 'dale otra vuelta' }).click();
    await expect(pieza(bucle, `vueltas/vuelta-${vuelta}`)).toBeVisible();
  }
  await expect(bucle.locator('.bucle__vigilada')).toHaveText([
    '21',
    '462 → 147',
    '21',
    '147 → 21',
    '21',
    '21 → 0',
  ]);
  await expect(bucle.locator('.bucle__final')).toContainText('El bucle sale y contesta 21');
});

test.describe('con el dedo', () => {
  test.use({ hasTouch: true });

  test('se corta, y una vuelta se toca por cualquier sitio de su fila', async ({ page }) => {
    const suelo = await abrir(page, 'el-suelo', 390);
    const tijeras = suelo.locator('.bucle__cortar');
    await tijeras.scrollIntoViewIfNeeded();
    const caja = await tijeras.boundingBox();
    await page.touchscreen.tap(
      (caja?.x ?? 0) + (caja?.width ?? 0) / 2,
      (caja?.y ?? 0) + (caja?.height ?? 0) / 2,
    );
    await expect(pieza(suelo, 'suelo/corte-1')).toBeVisible();

    const bucle = await abrir(page, 'tres-vueltas', 390);
    await bucle.getByRole('button', { name: 'dale otra vuelta' }).tap();
    const fila = bucle.locator('.bucle__vuelta').first();
    await fila.scrollIntoViewIfNeeded();
    const suya = await fila.boundingBox();
    await page.touchscreen.tap(
      (suya?.x ?? 0) + (suya?.width ?? 0) * 0.7,
      (suya?.y ?? 0) + (suya?.height ?? 0) / 2,
    );
    await expect(bucle.locator('.nota')).toContainText('Vuelta 1');
  });
});

for (const ancho of [320, 390, 1024]) {
  test(`a ${ancho} píxeles la tira fina no pisa la tabla, ni sus números se tocan`, async ({ page }) => {
    const bucle = await abrir(page, 'tres-vueltas', ancho);
    await bucle.getByRole('slider').focus();
    await page.keyboard.press('End');
    const medida = bucle.locator('.bucle__corte[data-fina] > .bucle__lado');
    await expect(medida).toHaveText('21');
    const [suya, tabla] = await Promise.all([
      medida.boundingBox(),
      bucle.locator('.bucle__tabla').boundingBox(),
    ]);
    expect((suya?.y ?? 0) + (suya?.height ?? Infinity)).toBeLessThan(tabla?.y ?? 0);
    // Y en la tabla, cada número acaba antes de que empiece el siguiente, y el último, antes del borde.
    const holguras = await bucle.locator('.bucle__vuelta').evaluateAll((filas) =>
      filas.flatMap((fila) => {
        const cajas = [...fila.children].map((celda) => celda.getBoundingClientRect());
        return cajas.map(
          ({ right }, lugar) => (cajas[lugar + 1]?.left ?? fila.getBoundingClientRect().right) - right,
        );
      }),
    );
    expect(Math.min(...holguras)).toBeGreaterThan(1);
  });
}

for (const ancho of [320, 390, 768, 1440]) {
  test(`a ${ancho} píxeles nada se sale`, async ({ page }) => {
    await abrir(page, 'tres-vueltas', ancho);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    ).toBe(0);
  });
}

for (const tema of ['light', 'dark'] as const) {
  test(`es accesible con el tema ${tema === 'light' ? 'claro' : 'oscuro'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    const bucle = await abrir(page, 'tres-vueltas');
    await bucle.getByRole('button', { name: 'dale otra vuelta' }).click();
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
    const mesa = await abrir(page, 'tres-vueltas', ancho);
    await limitarElAlto(page, alto);
    const altos = await altosDeLaHistoria(page, mesa);
    expect(altos).toHaveLength(1);
    expect(altos[0]).toBeLessThanOrEqual(alto + 1);
  });
}
