/** Los campos de bits en Chrome: se elige qué hilo avanza, se pierde una escritura, y lo que no cabe se queda corto. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { calentar } from '../laboratorio/calentar.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async ({ browser }) => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-campos-de-bits/Vista.muestra.astro');
  await calentar(browser, sitio.url);
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`);
const valor = (donde: Locator, id: string): Locator => pieza(donde, id).locator('[data-valor]').first();

async function abrir(pagina: Page, escena: string, conMovimiento = false): Promise<Locator> {
  await pagina.emulateMedia({ reducedMotion: conMovimiento ? 'no-preference' : 'reduce' });
  await pagina.setViewportSize({ width: 1100, height: 900 });
  await pagina.goto(sitio?.url ?? '');
  const mesa = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await mesa.scrollIntoViewIfNeeded();
  await expect(mesa).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  const sinApostar = mesa.getByRole('button', { name: 'Prefiero mirar sin apostar' });
  if (await sinApostar.isVisible()) await sinApostar.click();
  return mesa;
}

/** El botón que hay al lado de cada hilo. */
const avanza = (mesa: Locator, hilo: 1 | 2): Locator =>
  mesa
    .locator('.campos-hilo')
    .nth(hilo - 1)
    .getByRole('button');
const PALABRA = 'memoria/palabra-0';

test('el lector elige quién avanza, y el último en guardar se lleva por delante lo del otro', async ({
  page,
}) => {
  const mesa = await abrir(page, 'dos-hilos');
  await avanza(mesa, 1).click();
  await avanza(mesa, 2).click();
  for (const paso of ['vacía', 'coloca', 'guarda']) {
    await expect(avanza(mesa, 1)).toHaveText(paso);
    await avanza(mesa, 1).click();
  }
  await expect(avanza(mesa, 1)).toBeDisabled();
  await expect(valor(mesa, `${PALABRA}/par`)).toHaveText('1');
  // La copia del segundo es de antes, y se nota en el sitio de `par`.
  await expect(pieza(mesa, 'hilo-1')).toContainText('copia vieja');
  await expect(pieza(mesa, 'hilo-1/registro').locator('[data-como="viejo"]')).toHaveText('0');
  for (let paso = 0; paso < 3; paso += 1) await avanza(mesa, 2).click();
  await expect(valor(mesa, `${PALABRA}/vueltas`)).toHaveText('42');
  await expect(valor(mesa, `${PALABRA}/par`)).toHaveText('0');
  await expect(pieza(mesa, `${PALABRA}/par`).locator('s')).toHaveText('1');
});

test('de uno en uno no se pierde nada', async ({ page }) => {
  const mesa = await abrir(page, 'dos-hilos');
  for (const hilo of [1, 2] as const) {
    for (let paso = 0; paso < 4; paso += 1) await avanza(mesa, hilo).click();
  }
  await expect(valor(mesa, `${PALABRA}/par`)).toHaveText('1');
  await expect(valor(mesa, `${PALABRA}/vueltas`)).toHaveText('42');
});

test('ni un 9 ni un −1 caben en tres bits, y lo que no es un entero lo dice el campo', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  const campo = mesa.getByRole('textbox', { name: 'Lo que se pone en x' });
  const x = valor(mesa, `${PALABRA}/x`);
  await expect(campo).toHaveValue('9');
  await campo.fill('dos');
  await campo.press('Enter');
  expect(
    await campo.evaluate((elemento) =>
      elemento instanceof HTMLInputElement ? elemento.validationMessage : '',
    ),
  ).toBe('Aquí solo van números enteros.');
  await campo.fill('9');
  await campo.press('Enter');
  await expect(x).toHaveText('1');
  // Se queda escrito, para poder repetirlo.
  await expect(campo).toHaveValue('9');
  await campo.fill('−1');
  await campo.press('Enter');
  await expect(x).toHaveText('7');
  await expect(valor(mesa, `${PALABRA}/y`)).toHaveText('17');
  await mesa.getByRole('combobox', { name: 'Qué campo' }).selectOption('y');
  await mesa.getByRole('textbox', { name: 'Lo que se pone en y' }).fill('31');
  await mesa.getByRole('button', { name: 'Ponlo' }).click();
  await expect(valor(mesa, PALABRA)).toHaveText('ff 01 00 00');
});

test('mientras la palabra viaja al registro no se ven sus bits, y al volver se ven los de antes', async ({
  page,
}) => {
  const mesa = await abrir(page, 'cambiar-un-campo', true);
  const tira = mesa.locator('.tira').getByRole('slider');
  /** Deja la línea de tiempo a la mitad de un paso, con el dedo puesto. */
  const aMedias = async (paso: number): Promise<void> => {
    const caja = await mesa.locator('.tira__cuerpo').boundingBox();
    if (caja === null) throw new Error('La tira no se ve');
    const en = (cuanto: number): number => caja.x + (caja.width * cuanto) / 4;
    await page.mouse.move(en(paso - 1), caja.y + caja.height / 2);
    await page.mouse.down();
    await page.mouse.move(en(paso - 0.5), caja.y + caja.height / 2, { steps: 8 });
  };
  const bits = (id: string): Locator => pieza(mesa, id).locator('.campos-bits');
  await tira.press('Home');
  await aMedias(1);
  await expect(mesa.locator('.banco-dato')).toHaveText('8d 01 00 00');
  await expect(bits('hilo-0/registro')).toHaveCSS('visibility', 'hidden');
  await page.mouse.up();
  await expect(bits('hilo-0/registro')).toHaveCSS('visibility', 'visible');

  await tira.press('End');
  await tira.press('ArrowLeft');
  await expect(mesa.locator('.banco-dato')).toHaveCount(0);
  await aMedias(4);
  await expect(bits(PALABRA).and(mesa.locator('[data-antes]'))).toHaveCSS('visibility', 'visible');
  await expect(bits(PALABRA).and(mesa.locator(':not([data-antes])'))).toHaveCSS('visibility', 'hidden');
  await page.mouse.up();
});
