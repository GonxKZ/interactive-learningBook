/** Los errores de memoria en Chrome: la causa y el síntoma se separan delante de quien da los pasos. */
import { expect, test } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';
import {
  ANCHOS,
  abreSuNota,
  abrirEscena,
  arrastrarLaTira,
  avanzar,
  historia,
} from '../laboratorio/vista-viva.ts';

test.describe.configure({ mode: 'default', timeout: 120_000 });
let sitio: Sitio | undefined;
test.beforeAll(async () => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-errores-paso-a-paso/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

for (const ancho of ANCHOS) {
  test(`a ${ancho} px, al arrastrar el tiempo no falla nada ni se sale nada`, async ({ page }) => {
    await arrastrarLaTira(page, await abrirEscena(page, sitio?.url, 'otro-dueno', ancho));
  });
}

for (const ancho of [390, 1366]) {
  test(`a ${ancho} px, tocar un bloque abre su nota en la misma página`, async ({ page }) => {
    const mesa = await abrirEscena(page, sitio?.url, 'libre', ancho);
    await avanzar(mesa, 0, 2);
    await abreSuNota(mesa, mesa.locator('.errores-vida').first(), /byte|malloc/iu);
  });
}

test('el hilo del error crece paso a paso hasta que alguien lo nota', async ({ page }) => {
  const suya = historia(await abrirEscena(page, sitio?.url, 'otro-dueno'), 0);
  const mesa = page.locator('estratos-banco[data-escena="otro-dueno"]');
  const largo = async (): Promise<number> => {
    const hilo = suya.locator('.errores-hilo');
    return (await hilo.count()) === 0 ? 0 : hilo.evaluate((uno) => uno.getBoundingClientRect().width);
  };
  const largos: number[] = [];
  for (let paso = 0; paso < 9; paso += 1) {
    largos.push(await largo());
    await avanzar(mesa, paso, paso + 1);
  }
  largos.push(await largo());
  expect(largos.toSorted((uno, otro) => uno - otro)).toEqual(largos);
  expect(largos[0]).toBe(0);
  expect(largos.at(-1)).toBeGreaterThan(0);
});
