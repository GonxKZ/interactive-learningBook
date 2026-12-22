/** Las tres maneras de repartir la memoria en Chrome: la tira cortada, sus etiquetas, la cuenta y la RAM. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-base-y-limite/Vista.muestra.astro');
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
const centro = async (cual: Locator): Promise<number> => {
  const caja = await cual.boundingBox();
  if (caja === null) throw new Error('no se ve');
  return caja.x + caja.width / 2;
};

test('una dirección se compara, se suma y cae en su sitio de la RAM', async ({ page }) => {
  const mesa = await abrir(page, 'con-paginas');
  await mesa.getByRole('slider').last().focus();
  await page.keyboard.press('End');
  // La 30000 está en la página 7, que es la última que ha pedido el dibujo.
  await expect(pieza(mesa, 'acceso')).toContainText('lee la 30');
  await expect(pieza(mesa, 'mmu')).toContainText('página');
});

test('tocar un programa enseña lo que ve, y tocar su base señala dónde está pegado', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await mesa.getByRole('slider').last().focus();
  await page.keyboard.press('End');
  await pieza(mesa, 'reloj').click();
  await expect(mesa.locator('.reparto__mandos')).toContainText('El reloj:');
  // Las fichas de los demás siguen detrás, y la suya es la que ha quedado a la vista.
  await expect(pieza(mesa, 'reloj/ve-codigo')).toBeInViewport();
  await pieza(mesa, 'tabla-reloj/codigo').click();
  await expect(pieza(mesa, 'reloj/codigo')).toHaveAttribute('data-vecina', '');
  await expect(mesa.locator('.nota')).toContainText('Segmento del código del reloj');
});

test('se elige una dirección con el tirador y se pide', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await mesa.getByRole('slider').last().focus();
  await page.keyboard.press('End');
  await pieza(mesa, 'reloj').click();
  const tirador = mesa.getByRole('slider', { name: 'Dirección que pide el reloj' });
  await tirador.focus();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  await expect(tirador).toHaveAttribute('aria-valuetext', '64');
  await mesa.getByRole('button', { name: 'lee la 64' }).click();
  await expect(pieza(mesa, 'acceso')).toContainText('El reloj lee la 64');
});

test('al mudarse, el papel del programa cambia de sitio y su etiqueta, de base', async ({ page }) => {
  const mesa = await abrir(page, 'mudarse');
  const opcion = mesa.locator('.banco-apuesta button').first();
  if ((await opcion.count()) > 0) await opcion.click();
  const suyo = pieza(mesa, 'juego/espacio');
  const antes = [await suyo.boundingBox(), await pieza(mesa, 'tabla-juego/base').textContent()];
  await mesa.getByRole('slider').last().focus();
  await page.keyboard.press('End');
  await expect.poll(async () => suyo.boundingBox()).not.toEqual(antes[0]);
  expect(await pieza(mesa, 'tabla-juego/base').textContent()).not.toBe(antes[1]);
});

for (const ancho of [320, 390, 768, 1440]) {
  test(`a ${ancho} píxeles nada se sale, y ningún nombre de la tira pisa a otro`, async ({ page }) => {
    const mesa = await abrir(page, 'libre', ancho);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    ).toBe(0);
    await mesa.getByRole('slider').last().focus();
    await page.keyboard.press('End');
    const nombres = await mesa
      .locator('[data-mirada] .reparto__tramo > small')
      .evaluateAll((todos) =>
        todos.map((uno) => uno.getBoundingClientRect()).map(({ left, right }) => [left, right]),
      );
    for (const [lugar, [, acaba = 0]] of nombres.entries()) {
      const [empieza = Infinity] = nombres[lugar + 1] ?? [];
      expect(empieza).toBeGreaterThanOrEqual(acaba);
    }
  });
}

test('cada etiqueta cuelga del trozo al que pertenece', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await mesa.getByRole('slider').last().focus();
  await page.keyboard.press('End');
  const tira = await mesa.locator('[data-mirada] .reparto__suya').boundingBox();
  if (tira === null) throw new Error('no se ve');
  for (const [lugar, tramo] of ['codigo', 'monton', 'pila'].entries()) {
    const etiqueta = await centro(mesa.locator(`[data-mirada] .reparto__etiqueta[data-pieza$="/${tramo}"]`));
    expect(Math.abs(etiqueta - (tira.x + (tira.width * (lugar + 0.5)) / 3))).toBeLessThan(3);
  }
});

for (const tema of ['light', 'dark'] as const) {
  test(`es accesible con el tema ${tema === 'light' ? 'claro' : 'oscuro'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    const mesa = await abrir(page, 'libre');
    await mesa.getByRole('slider').last().focus();
    await page.keyboard.press('End');
    const { violations } = await new AxeBuilder({ page })
      .include('estratos-banco[data-escena="libre"]')
      .analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([]);
  });
}
