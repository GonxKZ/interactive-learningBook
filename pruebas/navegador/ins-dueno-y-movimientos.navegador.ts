/** Los dueños en Chrome: se toca una línea, se cambia el programa y se ve quién se destruye antes. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMesas } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';
import { ANCHOS, abrirEscena, loDicho, pieza } from '../laboratorio/vista-viva.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  sitio = await servirMesas();
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const abrir = (page: Page, escena: string, ancho: number): Promise<Locator> =>
  abrirEscena(page, `${sitio?.url ?? ''}mesa/ins-dueno-y-movimientos`, escena, ancho);
const alto = (mesa: Locator): Promise<number> =>
  mesa
    .locator('.formas')
    .first()
    .evaluate((dibujo) => dibujo.getBoundingClientRect().height);
const destruidos = (mesa: Locator): Locator => pieza(mesa, 'destruidos').locator('[data-valor]');

for (const ancho of ANCHOS)
  test(`al tocar una línea salen sus cambios y nada se mueve (${String(ancho)})`, async ({ page }) => {
    const mesa = await abrir(page, 'dos-variables', ancho);
    const antes = await alto(mesa);
    await pieza(mesa, 'linea/2').click();
    const suyos = mesa.getByRole('group', { name: 'Cambiar la línea 2' });
    await expect(suyos.getByRole('button')).toHaveCount(7);
    expect(await alto(mesa)).toBeCloseTo(antes, 0);
    for (const boton of await suyos.getByRole('button').all()) {
      const caja = await boton.boundingBox();
      expect(Math.min(caja?.width ?? 0, caja?.height ?? 0)).toBeGreaterThanOrEqual(44);
      // Con la nota de la línea abierta, que no tape ninguno.
      await boton.click({ trial: true });
    }
    await mesa.getByRole('button', { name: 'Quitar la nota' }).click();
    await expect(suyos.getByRole('button')).toHaveCount(7);
  });

test('en un teléfono se ve siempre la línea por la que va', async ({ page }) => {
  const mesa = await abrir(page, 'entrar-y-salir', 390);
  const tira = mesa.getByRole('slider', { name: 'La tira del tiempo' });
  // El programa no cabe entero: se entra en la función de arriba, se vuelve a la de abajo y se llega a la última llave.
  for (const linea of [5, 6, 1, 2, 3, 7, 8, 9]) {
    await tira.press('ArrowRight');
    const suya = mesa.locator(`[data-pieza="linea/${String(linea)}"][data-actual]`);
    await expect(suya).toBeVisible();
    await expect
      .poll(() =>
        suya.evaluate((una) => {
          const ventana = una.closest('.formas__cede')?.getBoundingClientRect();
          const { top, bottom } = una.getBoundingClientRect();
          return ventana !== undefined && top >= ventana.top - 1 && bottom <= ventana.bottom + 1;
        }),
      )
      .toBe(true);
  }
});

test('bajar una línea cambia quién se destruye antes', async ({ page }) => {
  const mesa = await abrir(page, 'dos-variables', 1366);
  const tira = mesa.getByRole('slider', { name: 'La tira del tiempo' });
  await tira.press('End');
  await expect(destruidos(mesa)).toHaveText(['"mar"', '"sol"']);
  await pieza(mesa, 'linea/2').click();
  await mesa.getByRole('button', { name: 'Baja la línea 2' }).click();
  await expect(destruidos(mesa)).toHaveText(['"sol"', '"mar"']);
  await expect(loDicho(mesa)).toContainText('línea 2');
});
