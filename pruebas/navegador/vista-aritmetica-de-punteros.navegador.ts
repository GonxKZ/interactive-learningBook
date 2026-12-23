/** La aritmética de punteros en Chrome: el puntero salta lo que mide su tipo y no pasa de uno más allá del final. */
import { expect, test } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';
import { ANCHOS, abreSuNota, abrirEscena, arrastrarLaTira, avanzar } from '../laboratorio/vista-viva.ts';

test.describe.configure({ mode: 'default', timeout: 120_000 });
let sitio: Sitio | undefined;
test.beforeAll(async () => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-aritmetica-de-punteros/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

for (const ancho of ANCHOS) {
  test(`a ${ancho} px, al arrastrar el tiempo no falla nada ni se sale nada`, async ({ page }) => {
    await arrastrarLaTira(page, await abrirEscena(page, sitio?.url, 'mismo-paso-distinto-tamano', ancho));
  });
}

for (const ancho of [390, 1366]) {
  test(`a ${ancho} px, tocar el sitio que hay detrás del último abre su nota en la misma página`, async ({
    page,
  }) => {
    const mesa = await abrirEscena(page, sitio?.url, 'libre', ancho);
    await abreSuNota(mesa, mesa.locator('.aritmetica-final').first(), /más allá del final/iu);
  });
}

test('con el mismo paso, cada puntero avanza lo que mide su tipo', async ({ page }) => {
  const mesa = await abrirEscena(page, sitio?.url, 'mismo-paso-distinto-tamano');
  const byteDe = (nombre: string): Promise<number> =>
    mesa
      .locator('.aritmetica-bandera', { hasText: `*${nombre}` })
      .evaluate((una) => Number(getComputedStyle(una).getPropertyValue('--byte')));
  const antes = await Promise.all(['l', 'e', 'm', 'p'].map(byteDe));
  await avanzar(mesa, 0, 1);
  const despues = await Promise.all(['l', 'e', 'm', 'p'].map(byteDe));
  expect(despues.map((byte, i) => byte - (antes[i] ?? 0))).toEqual([1, 4, 8, 8]);
});

test('con los mandos se llega a uno más allá del último, y leer ahí para el programa', async ({ page }) => {
  const mesa = await abrirEscena(page, sitio?.url, 'libre', 390);
  const mandos = mesa.getByRole('group', { name: 'Mover y leer p' });
  for (let veces = 0; veces < 5; veces += 1) await mandos.getByRole('button').nth(1).click();
  const p = mesa.locator('.aritmetica-bandera', { hasText: '*p' });
  await expect(p).toHaveAttribute('data-al-final', '');
  await mandos.getByRole('button').nth(2).click();
  await expect(mesa.locator('.aritmetica-cuenta')).toContainText('no está definido');
  await expect(mandos.getByRole('button').first()).toBeDisabled();
});
