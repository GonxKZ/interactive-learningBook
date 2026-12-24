/** El orden de una suma en Chrome: el árbol, lo que se toca y lo que cabe en cada página. */
import { expect, test } from '@playwright/test';
import { abrirLamina, mideSiempreLoMismo, PAGINAS, pieza, pulsar } from '../laboratorio/lamina.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(300_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-orden-de-suma/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('con el grande primero se pierden los pequeños, y con el grande al final no', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'el-grande-primero');
  const [primero, ultimo] = [banco.locator('.orden').first(), banco.locator('.orden').last()];
  const alEmpezar = await primero.innerText();
  await pulsar(banco, 'End');
  await expect(pieza(primero, 'suma-5')).toHaveText('100');
  await expect(pieza(ultimo, 'suma-5')).toHaveText('102');
  await pulsar(banco, 'Home');
  await expect.poll(async () => primero.innerText()).toBe(alEmpezar);
});

test('por parejas el árbol tiene tres plantas, y en fila siete', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'arbol-llano');
  await pulsar(banco, 'End');
  const plantas = async (cual: number): Promise<number> =>
    banco
      .locator('.orden')
      .nth(cual)
      .locator('[data-pieza^="suma-"]')
      .evaluateAll((sumas) => new Set(sumas.map((una) => Math.round(una.getBoundingClientRect().top))).size);
  expect(await plantas(0)).toBe(7);
  expect(await plantas(1)).toBe(3);
});

test('tocar una suma abre su nota', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'cuatro-ordenes');
  await pulsar(banco, 'End');
  await pieza(banco, 'suma-6').click();
  await expect(banco.locator('.nota')).toBeVisible();
});

for (const medida of PAGINAS) {
  test(`a ${medida.ventana} píxeles cabe en su página, no cambia de alto y no se sale a lo ancho`, async ({
    page,
  }) => {
    for (const escena of ['cuatro-ordenes', 'el-grande-primero', 'arbol-llano', 'libre']) {
      const banco = await abrirLamina(page, sitio?.url ?? '', escena, medida);
      await mideSiempreLoMismo(banco, '.orden', medida.alto);
    }
  });
}
