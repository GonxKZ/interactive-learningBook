/** La ruta hasta un capítulo en Chrome: lo que se elige con el dedo, lo que se tacha y lo que cabe en cada página. */
import { expect, test } from '@playwright/test';
import type { Locator } from '@playwright/test';
import { abrirLamina, mideSiempreLoMismo, PAGINAS, pieza, pulsar } from '../laboratorio/lamina.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(300_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-ruta-hasta-un-capitulo/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const porLeer = (banco: Locator): Locator => pieza(banco, 'ruta').locator('[data-valor]');
const apuntados = (banco: Locator): Locator => banco.locator('.sendero__apuntes li');

test('la ruta del ejercicio sale en ocho capítulos', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'con-el-primero-leido');
  await banco.getByRole('slider', { name: 'Adónde vas' }).fill('35');
  await banco.getByRole('slider', { name: 'El último que has leído' }).fill('22');
  await expect(pieza(banco, 'destino')).toHaveText('3·24');
  await expect(banco.getByText('Leer cualquier gramática')).toBeVisible();
  await pulsar(banco, 'End');
  await expect(porLeer(banco)).toHaveText('8');
  await expect(apuntados(banco).first()).toHaveText('3·12Del texto al árbol');
  await expect(apuntados(banco).last()).toHaveText('3·24Elegir instrucciones y registros');
});

test('marcar uno como leído quita también lo que lleva detrás', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'hasta-el-enlazador');
  await pulsar(banco, 'ArrowRight', 2);
  await banco.getByText('Marca «Unidades de traducción» como leído').click();
  await pulsar(banco, 'End');
  await expect(porLeer(banco)).toHaveText('1');
  await expect(pieza(banco, 'leidos')).toHaveText('1leído');
  await expect(banco.locator('[data-como="leido"]', { hasText: '3·25' })).toBeVisible();
});

test('tocar un capítulo abre su nota y enciende los caminos que pasan por él', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'hasta-el-enlazador');
  await pulsar(banco, 'End');
  await pieza(banco, 'ruta/gramaticas').click();
  await expect(banco.locator('.nota')).toContainText('Es el capítulo 3·11');
  await expect(banco.locator('.sendero__camino[data-encendida]')).toHaveCount(3);
});

for (const medida of PAGINAS) {
  test(`a ${medida.ventana} píxeles cabe en su página, no cambia de alto y no se sale a lo ancho`, async ({
    page,
  }) => {
    for (const escena of ['hasta-el-enlazador', 'dos-destinos', 'con-el-primero-leido']) {
      const banco = await abrirLamina(page, sitio?.url ?? '', escena, medida);
      await mideSiempreLoMismo(banco, '.sendero', medida.alto);
    }
  });
}
