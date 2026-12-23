/** Lo que no se escribe, en Chrome: el mismo cálculo en siete lenguajes, y lo que calla cada uno. */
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
  sitio = await servirMuestra('/src/ui/instrumentos/ins-lo-que-no-se-escribe/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

for (const ancho of ANCHOS) {
  test(`a ${ancho} px, al arrastrar el tiempo no falla nada ni se sale nada`, async ({ page }) => {
    await arrastrarLaTira(page, await abrirEscena(page, sitio?.url, 'al-lado-de-c', ancho));
  });
}

for (const ancho of [390, 1366]) {
  test(`a ${ancho} px, tocar una seña abre su nota en la misma página`, async ({ page }) => {
    const mesa = await abrirEscena(page, sitio?.url, 'lo-que-falta', ancho);
    await abreSuNota(mesa, pieza(mesa, 'sumar'), /x/u);
  });
}

test('al cambiar de lenguaje cambia el programa y se queda donde estaba', async ({ page }) => {
  const mesa = await abrirEscena(page, sitio?.url, 'lo-que-falta', 390);
  await avanzar(mesa, 0, 2);
  const suma = await pieza(mesa, 'x').innerText();
  await mesa.getByRole('button', { name: 'Python', exact: true }).click();
  await expect(mesa.locator('.callado-archivo').first()).toContainText('.py');
  await expect(pieza(mesa, 'x')).toHaveText(suma);
  await expect(mesa.locator('.callado mark').first()).toBeVisible();
});

test('la línea que se ejecuta está a la vista en los dos programas', async ({ page }) => {
  const mesa = await abrirEscena(page, sitio?.url, 'al-lado-de-c', 390);
  for (let paso = 0; paso < 8; paso += 1) {
    await avanzar(mesa, paso, paso + 1);
    for (const texto of await mesa.locator('.callado-texto').all()) {
      const dentro = await texto.evaluate((caja) => {
        const suya = caja.querySelector('[data-ahora]')?.getBoundingClientRect();
        const { top, bottom } = caja.getBoundingClientRect();
        return suya === undefined || (suya.bottom > top && suya.top < bottom);
      });
      expect(dentro, `paso ${paso + 1}`).toBe(true);
    }
  }
});
