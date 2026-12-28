/** El dibujo de la memoria externa en Chrome: lo que cuesta cada lectura, lo que se olvida y la memoria que hace falta. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default', timeout: 120_000 });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-memoria-externa/Vista.muestra.astro');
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

/** En la muestra: por filas frente a por columnas, y la tabla del ejercicio. */
const DOS_ORDENES = 0;
const EJERCICIO = 1;

for (const ancho of [390, 1366]) {
  test(`a ${ancho} px, tocar un dato abre su nota en la misma página`, async ({ page }) => {
    const mesa = await abrir(page, DOS_ORDENES, ancho);
    const dato = pieza(mesa, 'lejos/2/9').first();
    await dato.click();
    await expect(dato).toHaveAttribute('data-elegida', '');
    await expect(await laNota(mesa, ancho)).toContainText('Dato 9');
  });
}

test('el primer dato cuesta un viaje y el segundo sale gratis si se va por filas', async ({ page }) => {
  const mesa = await abrir(page, DOS_ORDENES, 1366);
  const [filas, columnas] = [0, 1].map((cual) => mesa.locator('.banco__historia').nth(cual));
  if (filas === undefined || columnas === undefined) throw new Error('Faltan historias');
  await avanzar(mesa, 0, 2);
  await expect(filas.locator('[data-coste="viaje"]')).toHaveCount(1);
  await expect(filas.locator('[data-coste="gratis"]')).toHaveCount(1);
  await expect(columnas.locator('[data-coste="viaje"]')).toHaveCount(2);
  await expect(filas.locator('.externa-bloque[data-cerca]')).toHaveCount(1);
});

test('en el ejercicio se cambia cuántos bloques caben y hay otros tantos huecos', async ({ page }) => {
  const mesa = await abrir(page, EJERCICIO, 1366);
  const huecos = await mesa.locator('.externa-hueco').count();
  await mesa.getByRole('slider', { name: 'Bloques que caben cerca' }).press('ArrowRight');
  await expect(mesa.locator('.externa-hueco')).toHaveCount(huecos + 1);
});
