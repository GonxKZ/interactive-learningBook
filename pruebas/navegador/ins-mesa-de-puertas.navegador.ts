/**
 * La mesa de puertas en Chrome: las palancas, la corriente y las puertas que se abren. Que todo quepa, se lea y se
 * alcance lo mide `vistas.navegador.ts`, igual que en las demás.
 */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  // Con la máquina ocupada, preparar la página tarda minutos. Agotarlo no dice nada de la mesa.
  test.setTimeout(600_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-mesa-de-puertas/Vista.muestra.astro');
});
/** Tras mover una palanca, el circuito tarda unos segundos en asentarse a la vista. */
test.beforeEach(() => {
  test.setTimeout(90_000);
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

async function abrir(pagina: Page, escena: string, ancho = 1100, alto = 900): Promise<Locator> {
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.goto(sitio?.url ?? '');
  const suya = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await suya.scrollIntoViewIfNeeded();
  await expect(suya).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  const pregunta = suya.getByText('Prefiero mirar sin apostar');
  if (await pregunta.isVisible()) await pregunta.click();
  return suya;
}

const palanca = (donde: Locator, entrada: string): Locator =>
  donde.getByRole('slider', { name: `Entrada ${entrada}`, exact: true });
const leido = (donde: Locator): Locator => donde.locator('.puertas__leido').first();
const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`).first();
const hoja = (donde: Locator): Locator => donde.locator('.puertas__abierta');

test('al mover una palanca se enciende la bombilla y se apunta la fila', async ({ page }) => {
  const mesa = await abrir(page, 'luz-de-la-escalera');
  await palanca(mesa, 'a').click();
  await expect(palanca(mesa, 'a')).toHaveAttribute('aria-valuetext', '3,3 V, un 1');
  await expect(leido(mesa)).toHaveText('1', { timeout: 10_000 });
  await expect(pieza(mesa, 'bombilla')).toHaveAttribute('data-encendida', '');
  await expect(pieza(mesa, 'tabla/fila-2').locator('[data-valor]')).toHaveText('1', { timeout: 10_000 });
  await palanca(mesa, 'b').click();
  await expect(leido(mesa)).toHaveText('0', { timeout: 10_000 });
  await expect(pieza(mesa, 'bombilla')).not.toHaveAttribute('data-encendida', '');
});

test('arrastrada, la palanca se queda a media tensión y el inversor se pone en corto', async ({ page }) => {
  const mesa = await abrir(page, 'inversor');
  const caja = await palanca(mesa, 'a').boundingBox();
  if (caja === null) throw new Error('no se ve la palanca');
  const [x, y] = [caja.x + caja.width / 2, caja.y + caja.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 48, { steps: 6 });
  await page.mouse.up();
  const campo = palanca(mesa, 'a');
  await expect.poll(async () => Number(await campo.getAttribute('aria-valuenow'))).toBeGreaterThan(1300);
  expect(Number(await campo.getAttribute('aria-valuenow'))).toBeLessThan(2000);
  await expect(mesa.locator('.puertas__letrero')).toHaveAttribute('data-como', 'en-corto', {
    timeout: 10_000,
  });
});

test('con el teclado se mueve la palanca y se abre una puerta', async ({ page }) => {
  const mesa = await abrir(page, 'xor-con-cuatro');
  const campo = palanca(mesa, 'b');
  await campo.focus();
  await page.keyboard.press('Space');
  await expect(campo).toHaveAttribute('aria-valuenow', '3300');
  await pieza(mesa, 'nand-4').focus();
  await page.keyboard.press('Enter');
  await expect(hoja(mesa)).toHaveAttribute('data-ruta', 'nand-4');
  await page.keyboard.press('Escape');
  await expect(hoja(mesa)).toHaveCount(0);
});

test('una puerta se abre al lado, sin tapar la mesa, y sus transistores tienen su nota', async ({ page }) => {
  const mesa = await abrir(page, 'xor-con-cuatro');
  const antes = await mesa.locator('.banco__hoja').boundingBox();
  await mesa.locator('[data-caja="nand-2"]').click();
  await expect(hoja(mesa)).toBeVisible();
  await expect
    .poll(async () => {
      const [suya, tablero] = [
        await hoja(mesa).boundingBox(),
        await mesa.locator('.puertas__tablero').boundingBox(),
      ];
      return suya !== null && tablero !== null && suya.x >= tablero.x + tablero.width;
    })
    .toBe(true);
  expect((await mesa.locator('.banco__hoja').boundingBox())?.height).toBeCloseTo(antes?.height ?? 0, 0);
  const lineas = await mesa.locator('.puertas__lineas path').getAttribute('d');
  expect(lineas).toMatch(/^M[\d.]+ [\d.]+L[\d.]+ [\d.]+M/u);
  await hoja(mesa).locator('[data-pieza="nand-2/p1"]').click();
  // La nota tiene sitio en tres partes de la página, y solo se ve en una.
  await expect(mesa.locator('.ficha__nombre').first()).toHaveText('pMOS p1 de la NAND 2');
});

test('ningún paso enseña una puerta que se equivoca sin decir que aún no ha cambiado', async ({ page }) => {
  const mesa = await abrir(page, 'xor-con-cuatro');
  await mesa.locator('[data-caja="nand-1"]').click();
  const valor = hoja(mesa).locator('.puertas__quien [data-valor]');
  for (let paso = 0; paso < 16; paso += 1) {
    const dice = (await valor.textContent()) ?? '';
    const [entra = '', sale = ''] = dice.split(' → ');
    if (/^[01] [01]$/u.test(entra) && /^[01]$/u.test(sale))
      expect(sale, dice).toBe(entra === '1 1' ? '0' : '1');
    await mesa.locator('.banco__dibujo').press('.');
    await page.waitForTimeout(60);
  }
});

test.describe('en un teléfono', () => {
  test.use({ hasTouch: true, isMobile: true });

  test('la hoja ocupa el dibujo, y desde ella se mueve la entrada y se ve la salida', async ({ page }) => {
    const mesa = await abrir(page, 'xor-con-cuatro', 390, 844);
    await mesa.locator('[data-caja="nand-1"]').tap();
    const anchoDe = async (cual: Locator) => Math.round((await cual.boundingBox())?.width ?? 0);
    const entero = await anchoDe(mesa.locator('.puertas'));
    // La hoja sale creciendo.
    await expect.poll(() => anchoDe(hoja(mesa))).toBe(entero);
    await palanca(hoja(mesa), 'a').tap();
    await palanca(hoja(mesa), 'b').tap();
    await expect(hoja(mesa).locator('.puertas__quien [data-valor]')).toHaveText('1 1 → 0', {
      timeout: 10_000,
    });
    await hoja(mesa)
      .getByRole('button', { name: 'Cerrar NAND 1' })
      .tap({ position: { x: 8, y: 40 } });
    await expect(hoja(mesa)).toHaveCount(0);
  });

  test('la palanca más pequeña mide lo que se le pide a una pieza del dibujo', async ({ page }) => {
    for (const escena of ['tres-rellanos', 'luz-de-la-escalera', 'decodificador', 'alu']) {
      const mesa = await abrir(page, escena, 320, 568);
      for (const una of await mesa.locator('.puertas__tablero .puertas__palanca').all()) {
        const caja = await una.boundingBox();
        expect(Math.min(caja?.width ?? 0, caja?.height ?? 0), escena).toBeGreaterThanOrEqual(24);
      }
    }
  });
});
