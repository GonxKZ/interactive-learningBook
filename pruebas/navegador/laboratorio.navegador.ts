/**
 * El banco de las simulaciones en Chrome: lo que se ve entre un paso y el siguiente, el dedo en la línea de
 * tiempo, el teclado, y lo que queda sin JavaScript y en papel.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

// La muestra levanta un servidor de Vite: uno para todo el archivo, y las pruebas en fila.
test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/laboratorio/Banco.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const ANCHOS = [320, 390, 768, 1024, 1440, 1920] as const;

/** En la muestra: `elige-el-orden`, `con-y-sin` y una con las tres escenas para elegir. */
const banco = (pagina: Page, cual: number) => pagina.locator('estratos-banco').nth(cual);
const pieza = (donde: Locator, id: string) => donde.locator(`[data-pieza="${id}"]`);
const boton = (donde: Locator, nombre: string) => donde.getByRole('button', { name: nombre, exact: true });

async function abrir(pagina: Page, ancho = 1024): Promise<string[]> {
  const errores: string[] = [];
  pagina.on('pageerror', ({ message }) => errores.push(message));
  pagina.on('console', (mensaje) => {
    if (mensaje.type() === 'error' || mensaje.type() === 'warning') errores.push(mensaje.text());
  });
  await pagina.setViewportSize({ width: ancho, height: 900 });
  await pagina.goto(sitio?.url ?? '');
  for (const cual of [0, 1, 2]) {
    await banco(pagina, cual).scrollIntoViewIfNeeded();
    await expect(banco(pagina, cual)).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  }
  return errores;
}

/** Lleva el ratón por la línea de tiempo pasando por esos puntos, que van de 0 a 1. */
async function mover(pagina: Page, donde: Locator, ...puntos: readonly number[]): Promise<void> {
  const caja = await donde.locator('.banco-tiempo').boundingBox();
  if (caja === null) throw new Error('La línea de tiempo no se ve');
  for (const punto of puntos) {
    await pagina.mouse.move(caja.x + caja.width * punto, caja.y + caja.height / 2, { steps: 3 });
  }
}

/** Lo mismo con el botón apretado desde el primer punto. No lo suelta. */
async function arrastrar(pagina: Page, donde: Locator, desde: number, hasta: number): Promise<void> {
  await donde.locator('.banco-tiempo').scrollIntoViewIfNeeded();
  await mover(pagina, donde, desde);
  await pagina.mouse.down();
  await mover(pagina, donde, hasta);
}

const quieto = (donde: Locator) =>
  expect
    .poll(() =>
      donde.evaluate(
        (elemento) =>
          elemento.querySelectorAll('.banco-dato').length +
          [...elemento.querySelectorAll<HTMLElement>('[data-pieza]')].filter(
            ({ style }) => style.translate !== '' || style.opacity !== '' || style.zIndex !== '',
          ).length,
      ),
    )
    .toBe(0);

test('arranca sobre lo pintado al construir, sin errores ni avisos', async ({ page }) => {
  const errores = await abrir(page);
  await expect(banco(page, 1).locator('.banco__paso')).toHaveText('Paso 0 de 10');
  expect(errores).toEqual([]);
});

test('a medio paso el dato va de camino, y el valor no cambia hasta que llega', async ({ page }) => {
  await abrir(page);
  const comparado = banco(page, 1);
  const sinCerrojo = comparado.locator('.banco__historia').nth(1);
  const copia = pieza(sinCerrojo, 'hilo-1/copia').locator('[data-valor]');
  await arrastrar(page, comparado, 0, 0.05);
  await expect(sinCerrojo.locator('.banco-dato')).toHaveText('0');
  await expect(copia).toHaveText('–');
  const [dato, salida, llegada] = await Promise.all([
    sinCerrojo.locator('.banco-dato').boundingBox(),
    pieza(sinCerrojo, 'cuenta').boundingBox(),
    copia.boundingBox(),
  ]);
  if (dato === null || salida === null || llegada === null) throw new Error('Falta algo por dibujar');
  expect(dato.y).toBeGreaterThan(llegada.y);
  expect(dato.y).toBeLessThan(salida.y + salida.height);

  // En la otra historia, el cerrojo va de la memoria al hilo por encima de lo que cruza.
  const cerrojo = pieza(comparado.locator('.banco__historia').first(), 'cerrojo');
  expect(await cerrojo.evaluate(({ style }: HTMLElement) => style.translate)).not.toBe('');

  await page.mouse.up();
  await quieto(comparado);
  await expect(copia).toHaveText('0');
});

test('al volver con el dedo por el mismo sitio se ve lo mismo', async ({ page }) => {
  await abrir(page);
  const comparado = banco(page, 1);
  const cerrojo = pieza(comparado.locator('.banco__historia').first(), 'cerrojo');
  await arrastrar(page, comparado, 0, 0.05);
  await expect.poll(() => cerrojo.evaluate(({ style }: HTMLElement) => style.translate)).not.toBe('');
  const ida = await cerrojo.boundingBox();
  await mover(page, comparado, 0.9, 0.05);
  await expect.poll(() => cerrojo.boundingBox()).toEqual(ida);
  await mover(page, comparado, 0);
  await page.mouse.up();
  await quieto(comparado);
  await expect(comparado.locator('.banco__paso')).toHaveText('Paso 0 de 10');
});

test('cambiar un ajuste con un dato a medio camino no deja escrito un valor de antes', async ({ page }) => {
  await abrir(page);
  const libre = banco(page, 2);
  await boton(libre, 'Como tú quieras').click();
  await libre.getByLabel('Con cerrojo').uncheck();
  const copia = pieza(libre, 'hilo-1/copia').locator('[data-valor]');
  await expect(copia).toHaveText('–');
  await boton(libre, 'Adelante').click();
  await expect(libre.locator('.banco-dato')).toBeVisible();
  await libre.getByLabel('Con cerrojo').check();
  await quieto(libre);
  await expect(copia).toHaveText('–');
  await expect(libre.locator('.banco__paso')).toHaveText('Paso 0 de 10');
});

test('con movimiento reducido cada paso se ve entero, sin trayecto', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  const comparado = banco(page, 1);
  await arrastrar(page, comparado, 0, 0.32);
  await expect(comparado.locator('.banco__paso')).toHaveText('Paso 3 de 10');
  await quieto(comparado);
  await page.mouse.up();
});

test('la línea de tiempo se maneja con el teclado y cuenta dónde se ha parado', async ({ page }) => {
  await abrir(page);
  const comparado = banco(page, 1);
  await comparado.getByRole('slider').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(comparado.getByRole('status')).toContainText('Paso 2 de 10');
  await page.keyboard.press('End');
  await expect(comparado.getByRole('status')).toContainText('Paso 10 de 10');
});

test('las piezas se recorren con el teclado y Intro abre su ficha', async ({ page }) => {
  await abrir(page);
  const uno = banco(page, 0);
  await boton(uno, 'Prefiero mirar sin apostar').click();
  await uno.getByRole('group', { name: /^Dibujo/u }).focus();
  const recorrido: string[] = [];
  for (let vuelta = 0; vuelta < 5; vuelta += 1) {
    await page.keyboard.press('PageDown');
    recorrido.push(await page.evaluate(() => document.activeElement?.getAttribute('data-pieza') ?? ''));
  }
  expect(recorrido).toEqual(['hilo-1', 'hilo-1/copia', 'cuenta', 'hilo-2', 'hilo-2/copia']);
  await page.keyboard.press('Enter');
  await expect(uno.locator('.banco-ficha')).toContainText('La copia del hilo 2');
  await page.keyboard.press('Escape');
  await expect(uno.locator('.banco-ficha')).toHaveCount(0);
});

test('abrir una ficha no mueve los mandos', async ({ page }) => {
  await abrir(page);
  const uno = banco(page, 0);
  await boton(uno, 'Prefiero mirar sin apostar').click();
  const antes = await boton(uno, 'Adelante').boundingBox();
  await pieza(uno, 'cuenta').click();
  await expect(uno.locator('.banco-ficha')).toBeVisible();
  expect(await boton(uno, 'Adelante').boundingBox()).toEqual(antes);
});

for (const ancho of ANCHOS) {
  test(`a ${ancho} píxeles nada se sale ni es demasiado pequeño para el dedo`, async ({ page }) => {
    await abrir(page, ancho);
    await boton(banco(page, 0), 'Prefiero mirar sin apostar').click();
    await pieza(banco(page, 0), 'hilo-1/copia').click();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    ).toBe(0);
    const pequenos = await page
      .locator('.banco-boton')
      .evaluateAll((botones) =>
        botones.filter((uno) => uno.getBoundingClientRect().height < 44).map((uno) => uno.textContent),
      );
    expect(pequenos).toEqual([]);
  });
}

for (const tema of ['light', 'dark'] as const) {
  test(`es accesible con el tema ${tema === 'light' ? 'claro' : 'oscuro'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    await abrir(page);
    await boton(banco(page, 0), 'Prefiero mirar sin apostar').click();
    await pieza(banco(page, 0), 'cuenta').click();
    const { violations } = await new AxeBuilder({ page }).include('main').analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([]);
  });
}

test('sin JavaScript y en papel quedan los fotogramas, y no los mandos', async ({ browser, page }) => {
  const sinGuiones = await browser.newContext({ javaScriptEnabled: false });
  const quieta = await sinGuiones.newPage();
  await quieta.goto(sitio?.url ?? '');
  await expect(quieta.locator('.banco-fotograma').first()).toBeVisible();
  await expect(quieta.getByRole('button')).toHaveCount(0);
  await sinGuiones.close();

  await abrir(page);
  await expect(page.locator('.banco-fotograma').first()).toBeHidden();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.banco-fotograma').first()).toBeVisible();
  await expect(page.locator('.banco-mandos').first()).toBeHidden();
});
