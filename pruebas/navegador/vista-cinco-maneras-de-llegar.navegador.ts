/** Cinco maneras de llegar, en Chrome: la caja se muda y cada una acaba donde acaba. */
import { expect, test } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';
import {
  ANCHOS,
  abreSuNota,
  abrirEscena,
  arrastrarLaTira,
  avanzar,
  pieza,
} from '../laboratorio/vista-viva.ts';

test.describe.configure({ mode: 'default', timeout: 120_000 });
let sitio: Sitio | undefined;
test.beforeAll(async () => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-cinco-maneras-de-llegar/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

for (const ancho of ANCHOS) {
  test(`a ${ancho} px, al arrastrar el tiempo no falla nada ni se sale nada`, async ({ page }) => {
    await arrastrarLaTira(page, await abrirEscena(page, sitio?.url, 'la-caja-crece', ancho));
  });
}

for (const ancho of [390, 1366]) {
  test(`a ${ancho} px, tocar el puntero abre su nota en la misma página`, async ({ page }) => {
    const mesa = await abrirEscena(page, sitio?.url, 'la-caja-crece', ancho);
    await abreSuNota(mesa, pieza(mesa, 'manera/puntero'), /puntero/iu);
  });
}

test('cuando la caja se muda, los tres que guardan la dirección se quedan mirando lo liberado', async ({
  page,
}) => {
  const mesa = await abrirEscena(page, sitio?.url, 'la-caja-crece');
  await avanzar(mesa, 0, 1);
  for (const manera of ['direccion', 'puntero', 'referencia'])
    await expect(pieza(mesa, `manera/${manera}`)).toContainText('ya liberado');
  for (const manera of ['indice', 'handle'])
    await expect(pieza(mesa, `manera/${manera}`)).toContainText('lleva a c');
});
