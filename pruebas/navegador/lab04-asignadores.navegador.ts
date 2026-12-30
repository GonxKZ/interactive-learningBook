/** Los asignadores de lab04 en Chrome: cada uno reparte a su manera, y el lector pide, libera y vacía. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  sitio = await servirMuestra('/src/ui/laboratorios/lab04/asignadores/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`).first();
const tira = (donde: Locator): Locator => donde.locator('.tira').getByRole('slider');
const boton = (donde: Locator, name: string | RegExp): Locator => donde.getByRole('button', { name });

/** Una escena despierta, sin apuesta y al principio de su tira. */
async function abrir(pagina: Page, escena: string, ancho = 1100, alto = 900): Promise<Locator> {
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.goto(sitio?.url ?? '');
  const suya = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await suya.scrollIntoViewIfNeeded();
  await expect(suya).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  const sinApostar = boton(suya, 'Prefiero mirar sin apostar');
  if (await sinApostar.isVisible()) await sinApostar.click();
  await tira(suya).press('Home');
  return suya;
}

/** Adelanta la tira tantos pasos como se le pidan. */
async function pasos(mesa: Locator, cuantos: number): Promise<void> {
  for (let dados = 0; dados < cuantos; dados += 1) await tira(mesa).press('ArrowRight');
}

const bloquesDe = (mesa: Locator, clave: string): Locator =>
  mesa.locator(`[data-pieza^="${clave}/bloque/"][data-clase="bloque"]`);

test('los cinco atienden las mismas órdenes, y cada uno dice cuánto ocupa', async ({ page }) => {
  const mesa = await abrir(page, 'la-misma-lista-para-los-cinco');
  // Tras diez operaciones de la traza quedan cuatro peticiones sin devolver.
  await pasos(mesa, 10);
  for (const clave of ['arena', 'pool', 'slab', 'buddy', 'lista']) {
    await expect(bloquesDe(mesa, clave)).toHaveCount(4);
  }
  const ocupa = await mesa.locator('.reparto__fila [data-valor]').allTextContents();
  expect(new Set(ocupa).size).toBeGreaterThan(1);
});

test('al tocar la tira de uno se ven sus trozos', async ({ page }) => {
  const mesa = await abrir(page, 'la-misma-lista-para-los-cinco', 390, 844);
  await pasos(mesa, 10);
  // Con el papel de los trozos a la vista, los de este quedan todavía más abajo.
  await mesa.locator('.reparto__cerca').scrollIntoViewIfNeeded();
  await expect(bloquesDe(mesa, 'buddy').first()).not.toBeInViewport();
  await pieza(mesa, 'buddy').click();
  await expect(bloquesDe(mesa, 'buddy').first()).toBeInViewport();
});

test('la nota de un trozo se abre en su página y se cierra con Escape', async ({ page }) => {
  const mesa = await abrir(page, 'todo-se-devuelve-junto');
  await pasos(mesa, 2);
  await pieza(mesa, 'arena/bloque/a/datos').click();
  const nota = mesa.locator('.nota');
  await expect(nota).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(nota).toHaveCount(0);
});

test('el lector pide, libera el que ha tocado y lo vacía todo', async ({ page }) => {
  const mesa = await abrir(page, 'rompelo-tu');
  const antes = await bloquesDe(mesa, 'lista').count();
  await boton(mesa, 'Pide 24 bytes').click();
  await boton(mesa, 'Pide 56 bytes').click();
  await expect(bloquesDe(mesa, 'lista')).toHaveCount(antes + 2);
  const suyo = bloquesDe(mesa, 'lista').last();
  const id = ((await suyo.getAttribute('data-pieza')) ?? '').replace('lista/bloque/', '');
  await suyo.click();
  await expect(mesa.locator('.nota')).toBeVisible();
  // La nota puede quedar encima de los botones. Al cerrarla se sigue ofreciendo el mismo.
  await page.keyboard.press('Escape');
  await boton(mesa, `libera ${id}`).click();
  await expect(pieza(mesa, `lista/bloque/${id}`)).toHaveCount(0);
  await boton(mesa, 'vacía').click();
  await expect(bloquesDe(mesa, 'lista')).toHaveCount(0);
});

test('en un teléfono se puede pedir sin que nada se salga', async ({ page }) => {
  const mesa = await abrir(page, 'libre', 390, 844);
  await boton(mesa, 'Pide 100 bytes').click();
  await expect(bloquesDe(mesa, 'arena')).toHaveCount(1);
  const [dibujo, mandos] = await Promise.all(
    ['.reparto', '.reparto__mandos'].map((cual) => mesa.locator(cual).boundingBox()),
  );
  if (!dibujo || !mandos) throw new Error('no se ve el dibujo');
  expect(mandos.x + mandos.width).toBeLessThanOrEqual(dibujo.x + dibujo.width + 1);
  expect(mandos.y + mandos.height).toBeLessThanOrEqual(dibujo.y + dibujo.height + 1);
});
