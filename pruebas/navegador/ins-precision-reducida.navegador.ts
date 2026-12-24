/** La precisión reducida en Chrome: los valores, sus escalas, lo que se toca y lo que cabe en cada página. */
import { expect, test } from '@playwright/test';
import { abrirLamina, mideSiempreLoMismo, PAGINAS, pieza, pulsar } from '../laboratorio/lamina.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(300_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-precision-reducida/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('70 000 no cabe en binary16 y en bfloat16 se queda en 70 144', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'dieciseis-bits');
  const [medio, bf] = [banco.locator('.precision').first(), banco.locator('.precision').last()];
  const alEmpezar = await medio.innerText();
  await pulsar(banco, 'End');
  await expect(pieza(medio, 'valor-3').locator('.precision__leido')).toContainText('∞');
  await expect(pieza(bf, 'valor-3').locator('.precision__leido')).toHaveText(/70\s144/u);
  await pulsar(banco, 'Home');
  await expect.poll(async () => medio.innerText()).toBe(alEmpezar);
});

test('tocar la escala de un grupo abre su nota', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'un-valor-enorme');
  await pulsar(banco, 'End');
  await pieza(banco, 'escala-1').click();
  await expect(banco.locator('.nota')).toBeVisible();
});

for (const medida of PAGINAS) {
  test(`a ${medida.ventana} píxeles cabe en su página, no cambia de alto y no se sale a lo ancho`, async ({
    page,
  }) => {
    for (const escena of ['un-valor-enorme', 'dos-grupos', 'sin-escala', 'dieciseis-bits', 'libre']) {
      const banco = await abrirLamina(page, sitio?.url ?? '', escena, medida);
      await mideSiempreLoMismo(banco, '.precision', medida.alto);
    }
  });
}
