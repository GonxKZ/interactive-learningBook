/** El paso por valor y por nombre en Chrome: las pestañas, la llamada que se escribe y lo que cabe en cada página. */
import { expect, test } from '@playwright/test';
import { abrirLamina, mideSiempreLoMismo, PAGINAS, pieza, pulsar } from '../laboratorio/lamina.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(300_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-paso-por-valor-y-por-nombre/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('la pestaña cambia cómo pasa un argumento, y con ella el resultado', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'una-formula');
  await pulsar(banco, 'End');
  const [porValor, porNombre] = [banco.locator('.pornombre').first(), banco.locator('.pornombre').last()];
  await expect(pieza(porValor, 'dentro/suma')).toContainText('4');
  await expect(pieza(porNombre, 'dentro/suma')).toContainText('10');
  await porValor.getByRole('button', { name: 'Pasa x por nombre' }).click();
  await pulsar(banco, 'End');
  await expect(pieza(porValor, 'dentro/suma')).toContainText('10');
});

test('se puede escribir otra llamada, y si no se entiende lo dice', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'cambiar-dos-cosas');
  const llamada = banco.getByRole('textbox', { name: 'La llamada' });
  const empezar = banco.getByRole('button', { name: 'Empezar con esto' });
  await llamada.fill('cuadrado(');
  await empezar.click();
  await expect(banco.getByRole('alert')).toBeVisible();
  await llamada.fill('cuadrado(t + 1)');
  await empezar.click();
  await expect(pieza(banco, 'argumentos')).toContainText('t + 1');
  await pulsar(banco, 'End');
  await expect(pieza(banco, 'dentro/cuadrado')).toContainText('64');
});

for (const medida of PAGINAS) {
  test(`a ${medida.ventana} píxeles cabe en su página, no cambia de alto y no se sale a lo ancho`, async ({
    page,
  }) => {
    for (const escena of ['una-formula', 'dos-calculos', 'cambiar-dos-cosas', 'dos-que-se-llaman-igual']) {
      const banco = await abrirLamina(page, sitio?.url ?? '', escena, medida);
      await mideSiempreLoMismo(banco, '.pornombre', medida.alto);
    }
  });
}
