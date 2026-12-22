/** El dibujo de la caché en Chrome: lo que se toca, lo que viaja y lo que queda a la vista cuando no cabe todo. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default', timeout: 120_000 });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/laboratorios/lab02/cache/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

/** En la muestra: una dirección, dos recorridos y la mesa libre. */
const UNA_DIRECCION = 0;
const DOS_RECORRIDOS = 1;
const LIBRE = 2;

const banco = (pagina: Page, cual: number) => pagina.locator('estratos-banco').nth(cual);
const pieza = (donde: Locator, id: string) => donde.locator(`[data-pieza="${id}"]`);
const boton = (donde: Locator, nombre: string) => donde.getByRole('button', { name: nombre, exact: true });

async function abrir(pagina: Page, cual: number, ancho: number, alto = 844): Promise<Locator> {
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.goto(sitio?.url ?? '');
  const mesa = banco(pagina, cual);
  await mesa.scrollIntoViewIfNeeded();
  await expect(mesa).toHaveAttribute('data-viva', '', { timeout: 60_000 });
  // La mesa libre no pregunta nada.
  if (cual !== LIBRE) await boton(mesa, 'Prefiero mirar sin apostar').click();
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

const laTira = (mesa: Locator) => mesa.getByRole('slider', { name: 'La tira del tiempo' });

async function avanzar(mesa: Locator, desde: number, hasta: number): Promise<void> {
  for (let paso = desde + 1; paso <= hasta; paso += 1) {
    await laTira(mesa).press('ArrowRight');
    await llegarA(mesa, paso);
  }
}

for (const ancho of [390, 1366]) {
  test(`a ${ancho} px, tocar un trozo de la dirección abre su nota y enciende lo que elige`, async ({
    page,
  }) => {
    const errores: string[] = [];
    page.on('pageerror', ({ message }) => errores.push(message));
    const mesa = await abrir(page, UNA_DIRECCION, ancho);
    await avanzar(mesa, 0, 7);
    const trozo = pieza(mesa, 'direccion/conjunto');
    await trozo.click();
    await expect(trozo).toHaveAttribute('data-elegida', '');
    await expect(pieza(mesa, 'nivel-1/conjunto-0')).toHaveAttribute('data-vecina', '');
    const nota = mesa.locator('.nota');
    await expect(nota).toContainText('Conjunto');
    const caja = await nota.boundingBox();
    expect(caja?.x).toBeGreaterThanOrEqual(0);
    expect((caja?.x ?? 0) + (caja?.width ?? 0)).toBeLessThanOrEqual(ancho);

    await pieza(mesa, 'direccion/desplazamiento').click();
    const filoDe = (donde: Locator) => donde.evaluate((elemento) => getComputedStyle(elemento).outlineStyle);
    expect(await filoDe(mesa.locator('.cache-via .cache-casilla[data-pedida]'))).toBe('solid');
    expect(errores).toEqual([]);
  });
}

test('la línea que se pide llega de la memoria a su vía, y el dato, al núcleo', async ({ page }) => {
  const mesa = await abrir(page, UNA_DIRECCION, 1366);
  await avanzar(mesa, 0, 3);
  await expect(pieza(mesa, 'nivel-1/copia-0')).toHaveCount(0);
  await avanzar(mesa, 3, 4);
  await expect(
    pieza(mesa, 'nivel-1/conjunto-0/via-0').locator('[data-pieza="nivel-1/copia-0"]'),
  ).toBeVisible();
  await expect(pieza(mesa, 'memoria/linea-0')).toHaveAttribute('data-copias', '1');
  await expect(pieza(mesa, 'nucleo').locator('[data-valor]')).toHaveText('0');
  await avanzar(mesa, 4, 5);
  await expect(pieza(mesa, 'nucleo').locator('[data-valor]')).toHaveText('3');
  await laTira(mesa).press('ArrowLeft');
  await llegarA(mesa, 4);
  await expect(pieza(mesa, 'nucleo').locator('[data-valor]')).toHaveText('0');
});

/** Lo que se sale del dibujo por los lados, y si la fila en la que se está se ve dentro de su ventana. */
const revisar = (dibujo: Element): { readonly sobra: number; readonly escondidas: readonly string[] } => ({
  sobra: dibujo.scrollWidth - dibujo.clientWidth,
  escondidas: [...dibujo.querySelectorAll('.cache-ventana, .cache-codigo')].flatMap((ventana) => {
    const fila = ventana.querySelector('[data-ahora]');
    if (fila === null) return [];
    const [marco, suya] = [ventana.getBoundingClientRect(), fila.getBoundingClientRect()];
    const cabe = suya.height <= marco.height;
    return cabe && (suya.top < marco.top - 1 || suya.bottom > marco.bottom + 1)
      ? [fila.getAttribute('data-pieza') ?? ventana.className]
      : [];
  }),
});

for (const ancho of [320, 390, 1366]) {
  test(`a ${ancho} px, al arrastrar el tiempo nada se sale y se ve la fila en la que se está`, async ({
    page,
  }) => {
    const errores: string[] = [];
    page.on('pageerror', ({ message }) => errores.push(message));
    const mesa = await abrir(page, DOS_RECORRIDOS, ancho);
    const tira = mesa.locator('.tira__cuerpo');
    await tira.scrollIntoViewIfNeeded();
    const caja = await tira.boundingBox();
    if (caja === null) throw new Error('La tira no se ve');
    const alPunto = (punto: number) =>
      page.mouse.move(caja.x + caja.width * punto, caja.y + caja.height / 2, { steps: 8 });
    await alPunto(0.02);
    await page.mouse.down();
    for (const punto of [0.9, 0.3, 0.6]) await alPunto(punto);
    await page.mouse.up();
    await expect
      .poll(() => mesa.evaluate((elemento) => elemento.querySelectorAll('.banco-dato').length))
      .toBe(0);
    for (const dibujo of await mesa.locator('.banco__dibujo').all()) {
      await expect.poll(() => dibujo.evaluate(revisar)).toEqual({ sobra: 0, escondidas: [] });
    }
    expect(errores).toEqual([]);
  });
}

test('en la mesa libre se pide una línea del mismo conjunto, y es la que entra', async ({ page }) => {
  const mesa = await abrir(page, LIBRE, 1366);
  await avanzar(mesa, 0, 7);
  const pedir = mesa.getByRole('button', { name: /^Tú lees/u }).first();
  await expect(pedir).toBeVisible();
  await pedir.click();
  await llegarA(mesa, 8);
  await expect(mesa.locator('.cache-direccion')).toHaveAttribute('data-pieza', 'direccion');
  await expect(pieza(mesa, 'programa/linea-5')).toBeVisible();
});
