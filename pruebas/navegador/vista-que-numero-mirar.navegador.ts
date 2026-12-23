/** El dibujo de las cuentas de memoria en Chrome: lo que se toca y lo que cambia al cerrar, escribir y abrir. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';
import { loQueSeSale } from '../laboratorio/vista-viva.ts';

test.describe.configure({ mode: 'default', timeout: 120_000 });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-que-numero-mirar/Vista.muestra.astro');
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

/** En la muestra: cerrar una a una, escribir en lo compartido y la escena libre. */
const CERRAR = 0;
const ESCRIBIR = 1;
const LIBRE = 2;

for (const ancho of [390, 1366]) {
  test(`a ${ancho} px, tocar una pregunta abre su nota y enciende la cuenta que la contesta`, async ({
    page,
  }) => {
    const mesa = await abrir(page, CERRAR, ancho);
    await pieza(mesa, 'pregunta-cerrar').click();
    await expect(await laNota(mesa, ancho)).toContainText('¿Cuánto recupero si cierro una?');
    await expect(mesa.locator('.numero')).toHaveAttribute('data-pregunta', 'cerrar');
  });
}

test('al cerrar una copia se va su fila, y las barras de la tabla siguen', async ({ page }) => {
  const mesa = await abrir(page, CERRAR, 1366);
  await expect(mesa.locator('.numero-copia')).toHaveCount(4);
  await expect(mesa.locator('.numero-barra')).toHaveCount(10);
  await avanzar(mesa, 0, 1);
  await expect(mesa.locator('.numero-copia')).toHaveCount(3);
  await expect(mesa.locator('.numero-barra')).toHaveCount(10);
});

test('al escribir en un trozo compartido sale otro que solo ve quien ha escrito', async ({ page }) => {
  const mesa = await abrir(page, ESCRIBIR, 1366);
  await avanzar(mesa, 0, 1);
  await expect(mesa.locator('.numero-barra')).toHaveCount(11);
  await expect(mesa.locator('.numero-barra[data-unica]')).toHaveAttribute('data-pieza', 'trozo-11');
});

test('en la escena libre se abre otra copia y aparece su fila', async ({ page }) => {
  const mesa = await abrir(page, LIBRE, 1366);
  const antes = await mesa.locator('.numero-copia').count();
  await mesa.getByRole('button', { name: 'Se abre otra copia del programa' }).click();
  await expect(mesa.locator('.numero-copia')).toHaveCount(antes + 1);
});
