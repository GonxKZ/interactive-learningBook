/** El tablero de las tres piezas en Chrome: la ficha del procesador pasa de unos a otros y no se queda por el camino. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-ejecucion-directa-limitada/Vista.muestra.astro');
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

/** Avanza por la tira del tiempo, un paso cada vez. */
async function avanzar(pagina: Page, mesa: Locator, pasos: number): Promise<void> {
  await mesa.getByRole('slider').last().focus();
  for (let paso = 0; paso < pasos; paso += 1) await pagina.keyboard.press('ArrowRight');
}
const PASOS = 6;

/** Encima de quién está la ficha. */
async function encimaDe(mesa: Locator): Promise<string | null> {
  return mesa.locator('.tres').evaluate((tablero) => {
    const ficha = tablero.querySelector('.tres__procesador')?.getBoundingClientRect();
    const huecos = [...tablero.querySelectorAll('.tres__hueco')];
    const suyo = huecos.find((hueco) => {
      const caja = hueco.getBoundingClientRect();
      return ficha !== undefined && Math.abs(caja.x - ficha.x) < 4 && Math.abs(caja.y - ficha.y) < 4;
    });
    return suyo?.getAttribute('data-en') ?? null;
  });
}

test('la ficha está siempre en el hueco de quien tiene el procesador', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  const vistos = new Set<string | null>();
  for (let paso = 0; paso < 12; paso += 1) {
    const quien = await mesa.locator('.tres__procesador').getAttribute('data-en');
    await expect.poll(async () => encimaDe(mesa)).toBe(quien);
    vistos.add(quien);
    await avanzar(page, mesa, 1);
  }
  expect(vistos).toContain('nucleo');
  expect(vistos).toContain('a');
});

test('una tecla se puede pulsar, y con un aviso esperando ya no', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await avanzar(page, mesa, PASOS);
  const tecla = mesa.locator('.banco__acciones').getByRole('button');
  if ((await tecla.count()) === 0) await avanzar(page, mesa, 1);
  await tecla.first().click();
  await expect(tecla).toHaveCount(0);
});

test('tocar las puertas del muro cuenta quién las apuntó', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await pieza(mesa, 'nucleo/puertas').click();
  await expect(mesa.locator('.nota')).toBeVisible();
  await expect(pieza(mesa, 'nucleo/rutinas')).toHaveAttribute('data-vecina', '');
});

for (const ancho of [320, 390, 768, 1440]) {
  test(`a ${ancho} píxeles el tablero cabe en su papel`, async ({ page }) => {
    const mesa = await abrir(page, 'libre', ancho);
    await avanzar(page, mesa, PASOS);
    const sobra = await mesa.locator('.tres').evaluate((tablero) => {
      const hasta = tablero.getBoundingClientRect().right;
      return [...tablero.querySelectorAll('[data-pieza]')]
        .filter((una) => una.getBoundingClientRect().right > hasta + 1)
        .map((una) => una.getAttribute('data-pieza'));
    });
    expect(sobra).toEqual([]);
  });
}

for (const tema of ['light', 'dark'] as const) {
  test(`es accesible con el tema ${tema === 'light' ? 'claro' : 'oscuro'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    const mesa = await abrir(page, 'libre');
    await avanzar(page, mesa, PASOS);
    const { violations } = await new AxeBuilder({ page })
      .include('estratos-banco[data-escena="libre"]')
      .analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([]);
  });
}
