/** Los errores y quién los ve, en Chrome: el puntero viejo, el dueño nuevo y las cinco protecciones a la vez. */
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
  pieza,
} from '../laboratorio/vista-viva.ts';

test.describe.configure({ mode: 'default', timeout: 120_000 });
let sitio: Sitio | undefined;
test.beforeAll(async () => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/laboratorios/lab04/errores/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

for (const ancho of ANCHOS) {
  test(`a ${ancho} px, al arrastrar el tiempo no falla nada ni se sale nada`, async ({ page }) => {
    await arrastrarLaTira(page, await abrirEscena(page, sitio?.url, 'el-inquilino-nuevo', ancho));
  });
}

for (const ancho of [390, 1366]) {
  test(`a ${ancho} px, tocar un puntero viejo abre su nota en la misma página`, async ({ page }) => {
    const mesa = await abrirEscena(page, sitio?.url, 'el-inquilino-nuevo', ancho);
    await avanzar(mesa, 0, 7);
    const vieja = pieza(historia(mesa, 0), 'nada/variable/vieja');
    await expect(vieja).toHaveAttribute('data-vieja', '');
    await abreSuNota(mesa, vieja, 'dirección');
  });
}

test('sin protección nadie se entera; con AddressSanitizer para en la primera lectura', async ({ page }) => {
  const mesa = await abrirEscena(page, sitio?.url, 'el-inquilino-nuevo');
  await avanzar(mesa, 0, 5);
  await expect(historia(mesa, 0).locator('[data-sello]')).toHaveCount(0);
  await expect(historia(mesa, 0).locator('.defensas-linea[data-falta]').last()).toBeVisible();
  await expect(historia(mesa, 1).locator('[data-sello="avisa"]')).toHaveCount(1);
  await expect(historia(mesa, 1).locator('.defensas-byte[data-tocado="no"]')).not.toHaveCount(0);
});

test('con las cinco a la vez, cada una sella la línea en la que se da cuenta', async ({ page }) => {
  const mesa = await abrirEscena(page, sitio?.url, 'cada-una-ve-lo-suyo');
  await mesa.getByRole('slider', { name: 'La tira del tiempo' }).press('End');
  await expect(mesa.locator('.defensas-puesto')).toHaveCount(5);
  await expect(pieza(mesa, 'programa/3').locator('[data-sello]')).toHaveCount(1);
});
