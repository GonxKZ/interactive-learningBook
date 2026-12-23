/** La máquina de Turing en Chrome: la cinta que corre bajo la cabeza, las letras que se cogen y la tabla. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-maquina-de-turing/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

async function abrir(pagina: Page, escena: string, ancho = 1024): Promise<Locator> {
  await pagina.setViewportSize({ width: ancho, height: 900 });
  await pagina.goto(sitio?.url ?? '');
  const suya = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await suya.scrollIntoViewIfNeeded();
  await expect(suya).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  return suya;
}
const simbolo = (donde: Locator, casilla: number): Locator =>
  donde.locator(`[data-casilla="${casilla}"] .turing__simbolo`);
const letra = (donde: Locator, cual: string): Locator => donde.locator(`[data-letra="${cual}"]`);

async function centro(cual: Locator): Promise<{ readonly x: number; readonly y: number }> {
  const caja = await cual.boundingBox();
  if (caja === null) throw new Error('no se ve');
  return { x: caja.x + caja.width / 2, y: caja.y + caja.height / 2 };
}

test('una letra se coge, se lleva a una casilla y se queda escrita', async ({ page }) => {
  const maquina = await abrir(page, 'sumar-uno');
  await expect(simbolo(maquina, 0)).toHaveText('1');
  await letra(maquina, '7').scrollIntoViewIfNeeded();
  const desde = await centro(letra(maquina, '7'));
  const hasta = await centro(maquina.locator('[data-casilla="0"]'));
  await page.mouse.move(desde.x, desde.y);
  await page.mouse.down();
  await page.mouse.move(hasta.x, hasta.y, { steps: 5 });
  await expect(maquina.locator('[data-casilla="0"]')).toHaveAttribute('data-destino', '');
  await page.mouse.up();
  await expect(simbolo(maquina, 0)).toHaveText('7');
  await expect(maquina.locator('[data-destino], [data-en-la-mano]')).toHaveCount(0);
});

test('con el teclado se escribe en la casilla que tiene el foco', async ({ page }) => {
  const maquina = await abrir(page, 'sumar-uno');
  await maquina.locator('[data-pieza="casilla-1"]').focus();
  await page.keyboard.press('5');
  await expect(simbolo(maquina, 1)).toHaveText('5');
  // La tabla no conoce la letra x.
  await page.keyboard.press('x');
  await expect(simbolo(maquina, 1)).toHaveText('5');
});

test('la casilla que se lee está siempre debajo de la cabeza', async ({ page }) => {
  const maquina = await abrir(page, 'cero-uno');
  await maquina.getByRole('slider').focus();
  for (let paso = 0; paso < 4; paso += 1) {
    const cabeza = await centro(maquina.locator('.turing__cabeza'));
    await expect
      .poll(async () => {
        const centros = await maquina
          .locator('[data-casilla]')
          .evaluateAll((casillas) =>
            casillas.map((una) => una.getBoundingClientRect()).map(({ x, width }) => x + width / 2),
          );
        return Math.min(...centros.map((x) => Math.abs(x - cabeza.x)));
      })
      .toBeLessThan(1.5);
    await page.keyboard.press('ArrowRight');
  }
});

test('la fila encendida es la que cuenta el texto', async ({ page }) => {
  const maquina = await abrir(page, 'cero-uno');
  const encendida = maquina.locator('.turing__fila[data-se-cuenta]');
  const primera = maquina.locator('.turing__fila').first();
  await expect(encendida).toHaveCount(1);
  await expect(primera).toHaveAttribute('data-se-cuenta', '');
  await maquina.getByRole('slider').focus();
  for (const fila of [1, 2, 3]) {
    await page.keyboard.press('ArrowRight');
    await expect(maquina.getByRole('status').filter({ hasText: `La fila ${fila} dice` })).toHaveCount(1);
    await expect(encendida).toHaveCount(1);
    await expect(maquina.locator('.turing__fila').nth(fila - 1)).toHaveAttribute('data-se-cuenta', '');
  }
});

test.describe('con el dedo', () => {
  test.use({ hasTouch: true });

  test('tocar una letra la escribe donde está la cabeza, y una fila cuenta qué hace', async ({ page }) => {
    const maquina = await abrir(page, 'sumar-uno', 390);
    const donde = Number(await maquina.locator('[data-casilla]').nth(7).getAttribute('data-casilla'));
    await letra(maquina, '4').scrollIntoViewIfNeeded();
    const cuatro = await centro(letra(maquina, '4'));
    await page.touchscreen.tap(cuatro.x, cuatro.y);
    await expect(simbolo(maquina, donde)).toHaveText('4');
    const fila = maquina.locator('.turing__fila').nth(2);
    await fila.scrollIntoViewIfNeeded();
    const suya = await centro(fila);
    await page.touchscreen.tap(suya.x, suya.y);
    await expect(maquina.locator('.nota')).toContainText('Fila 3');
  });
});

for (const ancho of [320, 390, 768, 1440]) {
  test(`a ${ancho} píxeles nada se sale`, async ({ page }) => {
    await abrir(page, 'sumar-uno', ancho);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    ).toBe(0);
  });
}

for (const tema of ['light', 'dark'] as const) {
  test(`es accesible con el tema ${tema === 'light' ? 'claro' : 'oscuro'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    await abrir(page, 'sumar-uno');
    const { violations } = await new AxeBuilder({ page }).include('main').analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([]);
  });
}

test('en un teléfono se ve la fila que se cuenta, y la cabecera no se va con las demás', async ({ page }) => {
  const maquina = await abrir(page, 'sumar-uno', 320);
  const tabla = maquina.locator('.turing__tabla');
  // El hueco que deja una página pequeña.
  await tabla.evaluate((una) => {
    una.style.maxBlockSize = '90px';
  });
  await maquina.getByRole('slider').focus();
  await page.keyboard.press('End');
  // La tabla se desplaza cuando se ha dibujado el paso, y con la máquina ocupada eso tarda.
  await expect(async () => {
    const marco = await tabla.boundingBox();
    const fila = await maquina.locator('.turing__fila[data-se-cuenta]').boundingBox();
    const cabecera = await maquina.locator('.turing__cabecera').first().boundingBox();
    if (marco === null || fila === null || cabecera === null) throw new Error('no se ve');
    expect(Math.abs(cabecera.y - marco.y)).toBeLessThan(2);
    expect(fila.y).toBeGreaterThanOrEqual(cabecera.y + cabecera.height - 1);
    expect(fila.y + fila.height).toBeLessThanOrEqual(marco.y + marco.height + 1);
  }).toPass({ timeout: 5000 });
});

test('la cabeza y su estado se tocan por separado', async ({ page }) => {
  const maquina = await abrir(page, 'sumar-uno');
  const carro = await maquina.locator('.turing__cabeza').boundingBox();
  if (carro === null) throw new Error('no se ve');
  await page.mouse.click(carro.x - 8, carro.y + 12);
  await expect(maquina.locator('[data-pieza="cabeza"]')).toHaveAttribute('data-elegida', '');
  await page.mouse.click(carro.x + carro.width / 2, carro.y + 12);
  await expect(maquina.locator('[data-pieza="cabeza/estado"]')).toHaveAttribute('data-elegida', '');
});

test('la cinta se corre con la mano hasta lo que ya no se ve, y al dar un paso vuelve a la cabeza', async ({
  page,
}) => {
  const maquina = await abrir(page, 'sumar-uno', 320);
  const ventana = maquina.locator('.turing__maquina');
  const lejos = maquina.locator('.turing__casilla').first();
  expect((await lejos.boundingBox())?.width ?? 0).toBeGreaterThanOrEqual(24);
  await ventana.evaluate((una) => {
    una.scrollLeft = 0;
  });
  await expect(lejos).toBeInViewport();
  await maquina.getByRole('slider').focus();
  await page.keyboard.press('ArrowRight');
  await expect
    .poll(async () =>
      Math.abs((await centro(maquina.locator('.turing__cabeza'))).x - (await centro(ventana)).x),
    )
    .toBeLessThan(2);
});
