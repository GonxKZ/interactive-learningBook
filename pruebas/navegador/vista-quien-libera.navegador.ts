/** Quién libera, en Chrome: poner un papelito cambia cómo acaba el programa. */
import { expect, test } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';
import { ANCHOS, abreSuNota, abrirEscena, arrastrarLaTira, avanzar } from '../laboratorio/vista-viva.ts';

test.describe.configure({ mode: 'default', timeout: 120_000 });
let sitio: Sitio | undefined;
test.beforeAll(async () => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-quien-libera/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

for (const ancho of ANCHOS) {
  test(`a ${ancho} px, al arrastrar el tiempo no falla nada ni se sale nada`, async ({ page }) => {
    await arrastrarLaTira(page, await abrirEscena(page, sitio?.url, 'prestar-y-ceder', ancho));
  });
}

for (const ancho of [390, 1366]) {
  test(`a ${ancho} px, tocar la barra de un trozo abre su nota en la misma página`, async ({ page }) => {
    const mesa = await abrirEscena(page, sitio?.url, 'prestar-y-ceder', ancho);
    await avanzar(mesa, 0, 3);
    await abreSuNota(mesa, mesa.locator('.libera-trozo').first(), /trozo/iu);
  });
}

test('sin ningún free se pierde memoria, y con uno en su sitio no', async ({ page }) => {
  const mesa = await abrirEscena(page, sitio?.url, 'prestar-y-ceder');
  const alFinal = async (): Promise<void> => {
    await mesa.getByRole('slider', { name: 'La tira del tiempo' }).press('End');
  };
  await alFinal();
  await expect(mesa.locator('.libera-cierre')).toContainText('pierde el trozo de a');
  await expect(mesa.locator('.libera-trozo[data-perdido]')).toHaveCount(1);
  await mesa.getByRole('button', { name: 'free(a); en el hueco 3' }).click();
  await expect(mesa.getByRole('button', { name: 'free(a); en el hueco 3' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  while ((await mesa.locator('.libera-cierre[data-cuando]').count()) === 0)
    await mesa.getByRole('slider', { name: 'La tira del tiempo' }).press('ArrowRight');
  await expect(mesa.locator('.libera-cierre')).toContainText('no pierde nada');
});
