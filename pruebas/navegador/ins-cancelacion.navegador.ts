/** La cancelación en Chrome: las cifras que se anulan, lo que se toca y lo que cabe en cada página. */
import { expect, test } from '@playwright/test';
import { abrirLamina, mideSiempreLoMismo, PAGINAS, pieza, pulsar } from '../laboratorio/lamina.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(300_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-cancelacion/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('de 11,2 − 11,1 queda una sola cifra, y al comparar se lee cuánto se ha equivocado', async ({
  page,
}) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'goldberg');
  const alEmpezar = await banco.locator('.cancelacion').innerText();
  await pulsar(banco, 'End');
  // Las dos primeras cifras de los dos productos son iguales y salen tachadas.
  await expect(pieza(banco, 'cuadrado').locator('[data-anulada]')).toHaveText(['1', '1']);
  await expect(pieza(banco, 'producto').locator('[data-anulada]')).toHaveText(['1', '1']);
  await expect(banco.locator('.cancelacion__exacto')).toContainText('0,0292');
  await expect(pieza(banco, 'comparacion')).toContainText('%');
  await pulsar(banco, 'Home');
  await expect.poll(async () => banco.locator('.cancelacion').innerText()).toBe(alEmpezar);
});

test('tocar la resta abre su nota', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'goldberg');
  await pulsar(banco, 'End');
  await pieza(banco, 'resta').click();
  await expect(banco.locator('.nota')).toBeVisible();
});

for (const medida of PAGINAS) {
  test(`a ${medida.ventana} píxeles cabe en su página, no cambia de alto y no se sale a lo ancho`, async ({
    page,
  }) => {
    for (const escena of ['goldberg', 'productos-lejanos', 'una-cifra-mas', 'libre']) {
      const banco = await abrirLamina(page, sitio?.url ?? '', escena, medida);
      await mideSiempreLoMismo(banco, '.cancelacion', medida.alto);
    }
  });
}
