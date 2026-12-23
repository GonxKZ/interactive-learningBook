/** El dibujo del contador de pasos en Chrome: las filas que se añaden y las barras que se comparan. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default', timeout: 120_000 });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-contador-de-pasos/Vista.muestra.astro');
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

/** En la muestra: inserción contra mezcla, y Fibonacci de uno en uno. */
const ORDENAR = 0;
const FIBONACCI = 1;

for (const ancho of [390, 1366]) {
  test(`a ${ancho} px, tocar una fila abre su nota en la misma página`, async ({ page }) => {
    const mesa = await abrir(page, ORDENAR, ancho);
    await avanzar(mesa, 0, 2);
    const fila = pieza(mesa, 'tabla/250').first();
    await fila.click();
    await expect(fila).toHaveAttribute('data-elegida', '');
    await expect(await laNota(mesa, ancho)).toContainText('comparaciones');
  });
}

test('la barra de inserción llega al final y la de mezcla se queda muy corta', async ({ page }) => {
  const mesa = await abrir(page, ORDENAR, 1366);
  await avanzar(mesa, 0, 3);
  const largo = async (historia: number): Promise<number> => {
    const barra = mesa.locator('.banco__historia').nth(historia).locator('.pasos-barra').last();
    return (await barra.boundingBox())?.width ?? 0;
  };
  expect(await largo(1)).toBeLessThan((await largo(0)) / 10);
});

test('cuando no caben todas las filas, la última se ve', async ({ page }) => {
  const mesa = await abrir(page, FIBONACCI, 390);
  await avanzar(mesa, 0, 16);
  const ventana = mesa.locator('.pasos-filas').first();
  await expect
    .poll(() =>
      ventana.evaluate((caja) => {
        const ultima = caja.lastElementChild;
        if (ultima === null) return Infinity;
        return Math.round(ultima.getBoundingClientRect().bottom - caja.getBoundingClientRect().bottom);
      }),
    )
    .toBeLessThanOrEqual(1);
});
