/** El índice textual en Chrome: con más gente hay más vueltas, y el tablero cabe en cada página. */
import { expect, test } from '@playwright/test';
import { abrirLamina, mideSiempreLoMismo, PAGINAS, pieza, pulsar } from '../laboratorio/lamina.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(300_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-indice-textual-de-dijkstra/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('con saltos la misma línea se repite, y con vueltas cada momento es uno', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'lo-mismo-con-saltos');
  await pulsar(banco, 'ArrowRight', 14);
  const veces = pieza(banco, 'veces').locator('[data-valor]');
  await expect(veces.first()).toHaveText('1');
  await expect(veces.last()).toHaveText('4');
});

test('con más gente en la puerta hay más vueltas', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'una-repeticion');
  await banco.getByRole('slider', { name: 'Personas en la puerta' }).fill('6');
  await pulsar(banco, 'End');
  await expect(pieza(banco, 'variables').locator('[data-valor]')).toHaveText('6');
  await expect(banco.locator('.donde__vuelta[data-vista]').last()).toHaveText('7');
});

for (const medida of PAGINAS) {
  test(`a ${medida.ventana} píxeles cabe en su página, no cambia de alto y no se sale a lo ancho`, async ({
    page,
  }) => {
    for (const escena of [
      'una-repeticion',
      'lo-mismo-con-saltos',
      'desde-un-procedimiento',
      'saltos-que-se-cruzan',
    ]) {
      const banco = await abrirLamina(page, sitio?.url ?? '', escena, medida);
      await mideSiempreLoMismo(banco, '.formas', medida.alto);
    }
  });
}
