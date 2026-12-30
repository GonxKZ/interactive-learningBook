/** El dibujo del canal en Chrome: lo que baja de etapa en etapa, el atajo que se usa y el hueco que se cuela. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default', timeout: 120_000 });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/laboratorios/lab02/canal/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

/** En la muestra: los atajos, la carga que se usa enseguida y la mesa libre. */
const EL_ATAJO = 0;
const CARGAR_Y_USAR = 1;
const LIBRE = 2;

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

async function avanzar(mesa: Locator, hasta: number): Promise<void> {
  for (let paso = 1; paso <= hasta; paso += 1) {
    await mesa.getByRole('slider', { name: 'La tira del tiempo' }).press('ArrowRight');
    await llegarA(mesa, paso);
  }
}

/** Las dos historias que se comparan. */
async function dosHistorias(mesa: Locator): Promise<readonly [Locator, Locator]> {
  const historias = mesa.locator('.banco__historia');
  await expect(historias).toHaveCount(2);
  return [historias.nth(0), historias.nth(1)];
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
    const mesa = await abrir(page, LIBRE, ancho);
    await arrastrar(page, mesa);
    for (const dibujo of await mesa.locator('.banco__dibujo').all()) {
      expect(await dibujo.evaluate(({ scrollWidth, clientWidth }) => scrollWidth - clientWidth)).toBe(0);
    }
    expect(errores).toEqual([]);
  });
}

for (const ancho of [390, 1366]) {
  test(`a ${ancho} px, tocar un operando abre su nota en la misma página`, async ({ page }) => {
    const mesa = await abrir(page, EL_ATAJO, ancho);
    await avanzar(mesa, 5);
    const operando = pieza(mesa, 'inst-3/a').first();
    await operando.click();
    await expect(operando).toHaveAttribute('data-elegida', '');
    const nota = mesa.locator('.nota');
    await expect(nota).toContainText('t0');
    const caja = await nota.boundingBox();
    expect(caja?.x).toBeGreaterThanOrEqual(0);
    expect((caja?.x ?? 0) + (caja?.width ?? 0)).toBeLessThanOrEqual(ancho);
  });
}

test('con los atajos puestos, los dos números que faltaban llegan por un cable', async ({ page }) => {
  const mesa = await abrir(page, EL_ATAJO, 1366);
  const [con, sin] = await dosHistorias(mesa);
  await avanzar(mesa, 5);
  await expect(con.locator('.canal-cable[data-en-uso]')).toHaveCount(2);
  await expect(sin.locator('.canal-cable[data-en-uso]')).toHaveCount(0);
  await expect(sin.locator('.canal-burbuja[data-causa="datos"]')).not.toHaveCount(0);
});

test('la suma que va detrás de la carga abre un hueco, y con otra en medio no hay ninguno', async ({
  page,
}) => {
  const mesa = await abrir(page, CARGAR_Y_USAR, 1366);
  const [seguidas, separadas] = await dosHistorias(mesa);
  await avanzar(mesa, 4);
  await expect(seguidas.locator('.canal-burbuja[data-causa="carga-y-uso"]')).toHaveCount(1);
  await expect(separadas.locator('.canal-burbuja')).toHaveCount(0);
});

test('en la huella solo asoman casillas enteras', async ({ page }) => {
  const mesa = await abrir(page, LIBRE, 1366);
  await avanzar(mesa, 9);
  const sobra = await mesa
    .locator('.canal-etapa .canal-huella')
    .first()
    .evaluate((huella) => {
      const casilla = huella.querySelector('i')?.getBoundingClientRect().width ?? 0;
      return huella.getBoundingClientRect().width % casilla;
    });
  expect(sobra).toBeLessThan(0.1);
});
