/** El mapa del proceso en Chrome: las regiones que aparecen, la que se pregunta, los ajustes y las notas. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-mapa-del-proceso/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`).first();
const tira = (donde: Locator): Locator => donde.locator('.tira').getByRole('slider');

/** Una escena despierta, sin apuesta y al principio de su tira. */
async function abrir(pagina: Page, escena: string, ancho = 1100, alto = 900): Promise<Locator> {
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.goto(sitio?.url ?? '');
  const suya = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await suya.scrollIntoViewIfNeeded();
  await expect(suya).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  const sinApostar = suya.getByRole('button', { name: 'Prefiero mirar sin apostar' });
  if (await sinApostar.isVisible()) await sinApostar.click();
  await tira(suya).press('Home');
  return suya;
}

/** Pasa la mano por toda la tira, adelante y atrás, y la suelta a la mitad. */
async function arrastrar(pagina: Page, mesa: Locator): Promise<void> {
  const caja = await tira(mesa).boundingBox();
  if (caja === null) throw new Error('no se ve la tira');
  const y = caja.y + caja.height / 2;
  await pagina.mouse.move(caja.x + 4, y);
  await pagina.mouse.down();
  for (const parte of [0.3, 0.9, 0.2, 1, 0.5])
    await pagina.mouse.move(caja.x + caja.width * parte, y, { steps: 4 });
  await pagina.mouse.up();
}

/** La nota se abre en la misma página y sin tapar lo que se ha tocado. */
async function abreSuNota(pagina: Page, mesa: Locator, id: string, dice: string): Promise<void> {
  const suya = pieza(mesa, id);
  await suya.click();
  const nota = mesa.locator('.nota');
  await expect(nota).toBeVisible();
  await expect(nota).toContainText(dice);
  await pagina.keyboard.press('Escape');
  await expect(nota).toHaveCount(0);
}

const regiones = (mesa: Locator): Locator => mesa.locator('.mapa__region');

/** Antes del primer paso solo está la página que Linux pone en todos los procesos. */
async function soloVsyscall(mesa: Locator): Promise<void> {
  await expect(regiones(mesa)).toHaveCount(1);
  await expect(pieza(mesa, 'vsyscall')).toBeVisible();
}

test('cada llamada pone sus regiones, y la última que cambia siempre se ve', async ({ page }) => {
  const mesa = await abrir(page, 'hasta-main', 390, 844);
  await soloVsyscall(mesa);
  let habia = 1;
  for (let paso = 1; paso <= 7; paso += 1) {
    await tira(mesa).press('ArrowRight');
    await expect.poll(() => regiones(mesa).count(), `paso ${paso}`).toBeGreaterThan(habia);
    habia = await regiones(mesa).count();
    const [nueva, papel] = await Promise.all([
      mesa.locator('.mapa__region[data-nueva]').last().boundingBox(),
      mesa.locator('.mapa__regiones').boundingBox(),
    ]);
    if (nueva === null || papel === null) throw new Error('falta la región nueva');
    expect(nueva.y + nueva.height).toBeLessThanOrEqual(papel.y + papel.height + 1);
    expect(nueva.y).toBeGreaterThanOrEqual(papel.y - 1);
  }
});

test('las direcciones van de mayor a menor', async ({ page }) => {
  const mesa = await abrir(page, 'hasta-main');
  await tira(mesa).press('End');
  const escritas = await mesa.locator('.mapa__region > span:first-child').allTextContents();
  const direcciones = escritas.map((una) => Number.parseInt(una.replace(/^0x/u, ''), 16));
  expect(direcciones.length).toBeGreaterThan(20);
  expect(direcciones).toEqual(direcciones.toSorted((una, otra) => otra - una));
});

test('arrastrar la tira arriba y abajo no deja nada de otro paso', async ({ page }) => {
  const mesa = await abrir(page, 'estatico');
  await tira(mesa).press('End');
  const alFinal = await regiones(mesa).count();
  await arrastrar(page, mesa);
  await tira(mesa).press('Home');
  await soloVsyscall(mesa);
  await tira(mesa).press('End');
  await expect(regiones(mesa)).toHaveCount(alFinal);
});

test('al tocar una región se abre su nota, y un segmento del archivo tiene la suya', async ({ page }) => {
  const mesa = await abrir(page, 'hasta-main');
  await tira(mesa).press('End');
  const primera = await regiones(mesa).first().getAttribute('data-pieza');
  if (primera === null) throw new Error('la región no se puede tocar');
  await abreSuNota(page, mesa, primera, 'KiB');
  await abreSuNota(page, mesa, 'archivo-programa/carga-1', 'bytes');
});

test('el lector pone nombre a la región que se pregunta, y si se equivoca sigue sin nombre', async ({
  page,
}) => {
  const mesa = await abrir(page, 'sin-nombres', 390, 844);
  const sinNombre = mesa.locator('.mapa__region:not([data-dueno])');
  const antes = await sinNombre.count();
  const preguntada = mesa.locator('.mapa__region[data-preguntada]');
  await expect(preguntada).toHaveCount(1);
  const nombres = mesa.locator('.mapa__nombres > button');
  await expect(nombres).toHaveCount(7);
  let toques = 0;
  while ((await sinNombre.count()) === antes && toques < 7) {
    await nombres.nth(toques).click();
    toques += 1;
  }
  expect(await sinNombre.count()).toBeLessThan(antes);
});
