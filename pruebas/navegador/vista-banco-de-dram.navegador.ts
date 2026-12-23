/** El dibujo del banco de DRAM en Chrome: la fila que se abre, la petición que se adelanta y lo que se estropea. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';
import { loQueSeSale } from '../laboratorio/vista-viva.ts';

test.describe.configure({ mode: 'default', timeout: 120_000 });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-banco-de-dram/Vista.muestra.astro');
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
      expect(await dibujo.evaluate(loQueSeSale)).toBeLessThanOrEqual(0);
    }
    expect(errores).toEqual([]);
  });
}

/** En la muestra: acertar o chocar, golpear una fila y ordenar la cola. */
const ACERTAR = 0;
const GOLPEAR = 1;
const COLA = 2;

for (const ancho of [390, 1366]) {
  test(`a ${ancho} px, tocar el búfer abre su nota en la misma página`, async ({ page }) => {
    const mesa = await abrir(page, ACERTAR, ancho);
    const bufer = pieza(mesa, 'bufer').first();
    await bufer.click();
    await expect(bufer).toHaveAttribute('data-elegida', '');
    await expect(await laNota(mesa, ancho)).toContainText('Búfer');
  });
}

test('al abrir una fila sale el cable a su búfer, y al leer llega la petición', async ({ page }) => {
  const historia = (await abrir(page, ACERTAR, 1366)).locator('.banco__historia').first();
  const mesa = page.locator('estratos-banco').nth(ACERTAR);
  await expect(historia.locator('.dram-cable')).toHaveCount(0);
  await avanzar(mesa, 0, 1);
  await expect(pieza(historia, 'fila-7')).toHaveAttribute('data-abierta', '');
  await expect(historia.locator('.dram-cable')).toHaveCount(1);
  await expect(historia.locator('.dram-recibida')).toHaveCount(0);
  await avanzar(mesa, 1, 2);
  await expect(historia.locator('.dram-recibida')).toHaveCount(1);
});

test('tocar una petición de la cola la pone la primera', async ({ page }) => {
  const mesa = await abrir(page, COLA, 390);
  const fichas = mesa.locator('.dram-ficha');
  await expect(fichas.first()).toHaveAttribute('data-pieza', 'peticion-1');
  await pieza(mesa, 'peticion-4').click();
  await expect(fichas.first()).toHaveAttribute('data-pieza', 'peticion-4');
});

test('a fuerza de golpes, una vecina acaba con un bit cambiado', async ({ page }) => {
  const historia = (await abrir(page, GOLPEAR, 1366)).locator('.banco__historia').first();
  const mesa = page.locator('estratos-banco').nth(GOLPEAR);
  await expect(historia.locator('.dram-fila[data-rota]')).toHaveCount(0);
  await mesa.getByRole('slider', { name: 'La tira del tiempo' }).press('End');
  await expect(historia.locator('.dram-fila[data-rota]').first()).toBeVisible();
});
