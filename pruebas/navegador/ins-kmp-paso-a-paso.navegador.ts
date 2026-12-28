/** La búsqueda ingenua, KMP y Horspool en Chrome: cuánto mira cada una, y que se llega a todas las letras. */
import { expect, test } from '@playwright/test';
import type { Locator } from '@playwright/test';
import { abrir, alPaso, historia, pieza, recorrer, tocar } from '../lab03/en-marcha.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
const url = (): string => sitio?.url ?? '';
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-kmp-paso-a-paso/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const miradas = (lamina: Locator, manera: string): Locator =>
  pieza(historia(lamina, 0), manera).locator('[data-valor]');

test('KMP encuentra lo mismo que la ingenua con siete miradas menos', async ({ page }) => {
  const { lamina, errores } = await abrir(page, url(), 'una-c-de-mas');
  await expect(miradas(lamina, 'kmp')).toHaveText('0 miradas');
  await alPaso(lamina, 1);
  await expect(miradas(lamina, 'kmp')).toHaveText('1 mirada');
  await alPaso(lamina, 20);
  await expect(miradas(lamina, 'kmp')).toHaveText('13 miradas');
  await expect(miradas(lamina, 'ingenua')).toHaveText('20 miradas');
  for (const manera of ['kmp', 'ingenua'])
    await expect(pieza(historia(lamina, 0), manera)).toContainText('encontrado');
  await recorrer(page, lamina);
  await expect(miradas(lamina, 'ingenua')).toHaveText('0 miradas');
  expect(errores).toEqual([]);
});

// Lo que se pidió a cambio de dejar letras de menos de 24 píxeles de ancho.
test('en 320 píxeles las letras miden 44 de alto, no hay hueco entre ellas y las flechas las recorren', async ({
  page,
}) => {
  const { lamina, errores } = await abrir(page, url(), 'empezar-por-el-final', 320);
  const letras = historia(lamina, 0).locator('[data-pieza^="kmp/letra-"]');
  await expect(letras).toHaveCount(16);
  const cajas = await letras.evaluateAll((todas) =>
    todas.map((letra) => {
      const { left, right, height } = letra.getBoundingClientRect();
      return { left, right, height };
    }),
  );
  expect(cajas.filter(({ height }) => height < 44)).toEqual([]);
  const huecos = cajas.slice(1).map(({ left }, i) => Math.abs(left - (cajas[i]?.right ?? 0)));
  expect(Math.max(...huecos)).toBeLessThan(0.1);

  await letras.first().focus();
  for (let lugar = 1; lugar < 16; lugar += 1) {
    await page.keyboard.press('ArrowRight');
    await expect(letras.nth(lugar)).toBeFocused();
  }
  expect(errores).toEqual([]);
});

test('en un teléfono se toca una letra, el patrón y quien busca', async ({ page }) => {
  const { lamina, errores } = await abrir(page, url(), 'una-c-de-mas', 390);
  await alPaso(lamina, 8);
  await tocar(lamina, 'kmp/letra-7', 'Letra 8 del texto');
  await tocar(lamina, 'kmp/patron', 'El patrón de KMP');
  await tocar(lamina, 'ingenua', 'La ingenua', '.buscar-nombre');
  expect(errores).toEqual([]);
});
