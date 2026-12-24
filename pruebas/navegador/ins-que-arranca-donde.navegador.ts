/** Qué arranca en cada tarjeta, en Chrome: el cubin que se usa, los dos errores y lo que cambia el lector. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';
import { historia } from '../laboratorio/vista-viva.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-que-arranca-donde/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`).first();
const valor = (donde: Locator, id: string): Locator => pieza(donde, id).locator('[data-valor]').first();
const tira = (donde: Locator): Locator => donde.locator('.tira').getByRole('slider');
const elegir = async (donde: Locator, grupo: string, opcion: string): Promise<void> => {
  const opciones = donde.getByRole('group', { name: grupo, exact: true });
  await opciones.getByRole('radio', { name: opcion, exact: true }).check();
};

/** Una escena despierta y al principio de su tira. */
async function abrir(pagina: Page, escena: string, ancho = 1100, alto = 900): Promise<Locator> {
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.goto(sitio?.url ?? '');
  const suya = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await suya.scrollIntoViewIfNeeded();
  await expect(suya).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  await tira(suya).press('Home');
  return suya;
}

test('una 8.9 usa el cubin de `sm_89` y no mira el PTX', async ({ page }) => {
  const mesa = await abrir(page, 'cuatro-casos');
  await tira(mesa).press('End');
  await expect(valor(mesa, 'final')).toHaveText('arranca');
  await expect(valor(mesa, 'ejecutable/cubin-75')).toHaveText('no');
  await expect(valor(mesa, 'ejecutable/cubin-89')).toHaveText('sí');
  await expect(valor(mesa, 'ejecutable/ptx')).toHaveText('–');
  await expect(mesa.locator('[data-usada]')).toHaveAttribute('data-pieza', 'ejecutable/cubin-89');
});

test('volver al principio borra las franjas y el resultado', async ({ page }) => {
  const mesa = await abrir(page, 'cuatro-casos');
  await tira(mesa).press('End');
  await tira(mesa).press('Home');
  await expect(mesa.locator('.donde__franja')).toHaveCount(0);
  await expect(pieza(mesa, 'final')).toHaveCount(0);
});

test('el mismo programa da un 222 con un controlador y arranca con el otro', async ({ page }) => {
  const mesa = await abrir(page, 'dos-controladores');
  await tira(mesa).press('End');
  await expect(valor(historia(mesa, 0), 'final')).toHaveText('error 222');
  await expect(valor(historia(mesa, 1), 'final')).toHaveText('arranca');
});

test('con solo un cubin de otra generación sale un 209, también en un teléfono', async ({ page }) => {
  const mesa = await abrir(page, 'cuatro-casos', 390, 844);
  await elegir(mesa, 'Cubins', 'sm_80');
  await elegir(mesa, 'PTX', 'Ninguno');
  await elegir(mesa, 'Tarjeta', '9.0');
  await tira(mesa).press('End');
  await expect(valor(mesa, 'final')).toHaveText('error 209');
  await elegir(mesa, 'Tarjeta', '8.6');
  await tira(mesa).press('End');
  await expect(valor(mesa, 'final')).toHaveText('arranca');
});

test('al tocar el resultado se lee el mensaje del controlador', async ({ page }) => {
  const mesa = await abrir(page, 'dos-controladores');
  await tira(mesa).press('End');
  await pieza(historia(mesa, 0), 'final').click();
  await expect(mesa.locator('.nota')).toContainText('unsupported toolchain');
  await page.keyboard.press('Escape');
  await expect(mesa.locator('.nota')).toHaveCount(0);
  await pieza(historia(mesa, 0), 'ejecutable/ptx').click();
  await expect(mesa.locator('.nota')).toContainText('no se ha traducido');
});
