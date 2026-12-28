/** La MPU en Chrome: las cosas se cambian de sitio, y con la pantalla fuera de la SRAM el fallo salta antes. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { calentar } from '../laboratorio/calentar.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async ({ browser }) => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-regiones-de-la-mpu/Vista.muestra.astro');
  await calentar(browser, sitio.url);
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`);
const tira = (mesa: Locator): Locator => mesa.locator('.tira').getByRole('slider');
const cosa = (mesa: Locator): Locator => mesa.getByRole('combobox', { name: 'Qué se cambia de sitio' });
const sitioDe = (mesa: Locator): Locator =>
  mesa.getByRole('textbox', { name: /^(?:Dónde empieza|Desde dónde crece)$/u });
const tamanoDe = (mesa: Locator): Locator => mesa.getByRole('combobox', { name: 'Cuánto mide la región' });

async function abrir(pagina: Page, width = 1100, height = 900): Promise<Locator> {
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width, height });
  await pagina.goto(sitio?.url ?? '');
  const mesa = pagina.locator('estratos-banco[data-escena="libre"]');
  await mesa.scrollIntoViewIfNeeded();
  await expect(mesa).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  return mesa;
}

async function poner(mesa: Locator, cual: string, en: string): Promise<void> {
  await cosa(mesa).selectOption(cual);
  await sitioDe(mesa).fill(en);
  await mesa.getByRole('button', { name: 'poner', exact: true }).click();
}

test('con las variables arriba, la pantalla empieza donde no hay memoria y no se pierde nada', async ({
  page,
}) => {
  const mesa = await abrir(page);
  await poner(mesa, 'pila', '0x200017F8');
  await poner(mesa, 'caja', '0x20001800');
  await tira(mesa).press('End');
  await expect(pieza(mesa, 'caja')).toContainText('llena');
  await expect(mesa.getByText('no hay memoria').first()).toBeVisible();
  await expect(mesa.getByText('Hasta aquí no se ha estropeado ninguna partícula.').first()).toBeVisible();
});

test('lo que no puede ser se dice, y todo se queda como estaba', async ({ page }) => {
  const mesa = await abrir(page);
  await poner(mesa, 'caja', '0x20000801');
  await expect(mesa.getByText('Ahí no puede empezar.').first()).toBeVisible();
  await expect(sitioDe(mesa)).toHaveValue('0x20000000');
});

test('sin la región, el programa acaba y cuenta una partícula quieta', async ({ page }) => {
  const mesa = await abrir(page);
  await cosa(mesa).selectOption('region');
  await tamanoDe(mesa).selectOption('nada');
  await mesa.getByRole('button', { name: 'quitar', exact: true }).click();
  await expect(pieza(mesa, 'region-0')).toHaveCount(0);
  await tira(mesa).press('End');
  await expect(pieza(mesa, 'quietas')).toContainText('quietas: 1');
});

test('al tocar la caja en la memoria, los mandos son los suyos', async ({ page }) => {
  const mesa = await abrir(page);
  const bytes = await mesa.locator('.mpu__bytes').boundingBox();
  if (bytes === null) throw new Error('no se ve la memoria');
  await page.mouse.click(bytes.x + bytes.width / 2, bytes.y + bytes.height * 0.9);
  await expect(pieza(mesa, 'caja')).toHaveAttribute('data-elegida', '');
  await expect(cosa(mesa)).toHaveValue('caja');
  await expect(sitioDe(mesa)).toHaveValue('0x20000000');
});

test('en un teléfono caben los mandos de la región, y al borrar lo último vuelve su tamaño', async ({
  page,
}) => {
  const mesa = await abrir(page, 320, 568);
  const boton = mesa.getByRole('button', { name: 'poner', exact: true });
  await cosa(mesa).selectOption('region');
  await tamanoDe(mesa).selectOption('64 B');
  await boton.click();
  await expect(mesa.getByText('múltiplo de su tamaño').first()).toBeVisible();
  await expect(tamanoDe(mesa)).toHaveValue('32');
  await sitioDe(mesa).fill('0x20000840');
  await tamanoDe(mesa).selectOption('64 B');
  await boton.click();
  await expect(sitioDe(mesa)).toHaveValue('0x20000840');
  await expect(tamanoDe(mesa)).toHaveValue('64');
  await mesa.getByRole('button', { name: 'Borra lo último' }).click();
  await expect(tamanoDe(mesa)).toHaveValue('32');
  const sobra = await mesa.locator('.mpu').evaluate((dibujo) => dibujo.scrollWidth - dibujo.clientWidth);
  expect(sobra).toBeLessThanOrEqual(0);
});
