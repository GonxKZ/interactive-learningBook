/** El dibujo del tubo en Chrome: la palabra que cruza, las tres cuentas y las dos memorias. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default', timeout: 120_000 });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-cuello-de-botella/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const pieza = (donde: Locator, id: string) => donde.locator(`[data-pieza="${id}"]`);

async function abrir(pagina: Page, cual: number, ancho: number, alto = 844): Promise<Locator> {
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.goto(sitio?.url ?? '');
  const mesa = pagina.locator('estratos-banco').nth(cual);
  await mesa.scrollIntoViewIfNeeded();
  await expect(mesa).toHaveAttribute('data-viva', '', { timeout: 60_000 });
  const sinApostar = mesa.getByRole('button', { name: 'Prefiero mirar sin apostar', exact: true });
  if ((await sinApostar.count()) > 0) await sinApostar.click();
  return mesa;
}

const llegarA = (mesa: Locator, paso: number) =>
  expect
    .poll(() =>
      mesa
        .locator('.banco__dibujo')
        .first()
        .evaluate((dibujo) => getComputedStyle(dibujo).getPropertyValue('--paso')),
    )
    .toBe(String(paso));

async function avanzar(mesa: Locator, desde: number, hasta: number): Promise<void> {
  for (let paso = desde + 1; paso <= hasta; paso += 1) {
    await mesa.getByRole('slider', { name: 'La tira del tiempo' }).press('ArrowRight');
    await llegarA(mesa, paso);
  }
}

/** La nota de lo que se ha tocado, entera dentro de la página. */
async function laNota(mesa: Locator, ancho: number): Promise<Locator> {
  const nota = mesa.locator('.nota');
  await expect(nota).toBeVisible();
  const caja = await nota.boundingBox();
  expect(caja?.x).toBeGreaterThanOrEqual(0);
  expect((caja?.x ?? 0) + (caja?.width ?? 0)).toBeLessThanOrEqual(ancho);
  return nota;
}

/** Lleva el tiempo de un lado a otro con el ratón y lo suelta en medio. */
async function arrastrar(pagina: Page, mesa: Locator): Promise<void> {
  const tira = mesa.locator('.tira__cuerpo');
  await tira.scrollIntoViewIfNeeded();
  const caja = await tira.boundingBox();
  if (caja === null) throw new Error('La tira no se ve');
  const alPunto = (punto: number) =>
    pagina.mouse.move(caja.x + caja.width * punto, caja.y + caja.height / 2, { steps: 8 });
  await alPunto(0.02);
  await pagina.mouse.down();
  for (const punto of [0.9, 0.3, 0.6]) await alPunto(punto);
  await pagina.mouse.up();
  await expect
    .poll(() => mesa.evaluate((elemento) => elemento.querySelectorAll('.banco-dato').length))
    .toBe(0);
}

for (const ancho of [320, 390, 1366]) {
  test(`a ${ancho} px, al arrastrar el tiempo no falla nada ni se sale nada`, async ({ page }) => {
    const errores: string[] = [];
    page.on('pageerror', ({ message }) => errores.push(message));
    const mesa = await abrir(page, 0, ancho);
    await arrastrar(page, mesa);
    for (const dibujo of await mesa.locator('.banco__dibujo').all()) {
      expect(await dibujo.evaluate(({ scrollWidth, clientWidth }) => scrollWidth - clientWidth)).toBe(0);
    }
    expect(errores).toEqual([]);
  });
}

/** En la muestra: el bucle, y un tubo frente a dos. */
const BUCLE = 0;
const DOS_TUBOS = 1;

for (const ancho of [390, 1366]) {
  test(`a ${ancho} px, tocar el tubo abre su nota en la misma página`, async ({ page }) => {
    const mesa = await abrir(page, BUCLE, ancho);
    await avanzar(mesa, 0, 1);
    await pieza(mesa, 'tubo').click();
    await expect(await laNota(mesa, ancho)).toContainText('la orden LOAD 10');
  });
}

test('en cada turno cruza una palabra y se apunta en su cuenta', async ({ page }) => {
  const mesa = await abrir(page, BUCLE, 1366);
  const lleva = (cuenta: string) => pieza(mesa, cuenta).locator('[data-valor]');
  await avanzar(mesa, 0, 1);
  await expect(pieza(mesa, 'tubo').locator('[data-valor]')).toHaveText('26');
  await expect(lleva('cuenta-ordenes')).toHaveText('1');
  await avanzar(mesa, 1, 2);
  await expect(pieza(mesa, 'tubo').locator('[data-valor]')).toHaveText('5');
  await expect(lleva('cuenta-datos')).toHaveText('1');
  await expect(mesa.locator('.tubo-celda[data-toca]')).toHaveCount(1);
});

test('con dos tubos viajan a la vez una orden y un dato', async ({ page }) => {
  const historia = (await abrir(page, DOS_TUBOS, 1366)).locator('.banco__historia').first();
  const mesa = page.locator('estratos-banco').nth(DOS_TUBOS);
  await avanzar(mesa, 0, 2);
  await expect(historia.locator('.tubo-tubo[data-sentido]')).toHaveCount(2);
});
