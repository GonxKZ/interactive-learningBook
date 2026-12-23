/** El AllReduce en Chrome: los trozos se llenan, el tiempo es el del capítulo y los ajustes cambian la historia. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-coste-de-un-allreduce/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const tira = (donde: Locator): Locator => donde.locator('.tira').getByRole('slider');

/** Una escena despierta, sin apuesta y al principio de su tira. */
async function abrir(pagina: Page, escena: string, ancho = 1100, alto = 900): Promise<Locator> {
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.goto(sitio?.url ?? '');
  const suya = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await suya.scrollIntoViewIfNeeded();
  await expect(suya).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  const sinApostar = suya.getByRole('button', { name: 'Prefiero mirar sin apostar' });
  if (await sinApostar.isVisible()) await sinApostar.click();
  await tira(suya).press('Home');
  return suya;
}

test('en tres rondas hay un trozo acabado en cada tarjeta, y en seis lo están todos', async ({ page }) => {
  const mesa = await abrir(page, 'cuatro-en-anillo');
  const acabados = mesa.locator('.suma-trozo[data-acabado]');
  await expect(acabados).toHaveCount(0);
  for (let ronda = 0; ronda < 3; ronda += 1) await tira(mesa).press('ArrowRight');
  await expect(acabados).toHaveCount(4);
  await tira(mesa).press('End');
  await expect(acabados).toHaveCount(16);
  await expect(mesa.locator('.suma-tarjeta[data-acabada]')).toHaveCount(4);
});

test('las dos historias se miden con la misma regla, y con un vector corto acaba antes el árbol', async ({
  page,
}) => {
  const mesa = await abrir(page, 'vector-corto');
  await tira(mesa).press('End');
  await expect(mesa.locator('.suma-extremos > :last-child')).toHaveText(['150 µs', '150 µs']);
  await expect(mesa.locator('.suma-total > b')).toHaveText(['141 µs', '61,8 µs']);
});

test('una tarjeta abre su nota, y una flecha se enciende con ella', async ({ page }) => {
  const mesa = await abrir(page, 'cuatro-en-anillo');
  await tira(mesa).press('ArrowRight');
  await mesa.locator('[data-pieza="tarjeta-1"]').click();
  await expect(mesa.locator('.nota')).toContainText('Un trozo está acabado cuando lleva sumadas');
  await expect(mesa.locator('.suma-mensaje > [data-encendida]')).not.toHaveCount(0);
});

test('al cambiar el tamaño, la marca se mueve por la gráfica, también en un teléfono', async ({ page }) => {
  const mesa = await abrir(page, 'libre', 390, 844);
  const punto = mesa.locator('.suma-punto[data-suya]');
  const antes = Number(await punto.getAttribute('cx'));
  await mesa.getByRole('slider', { name: /El vector/u }).press('ArrowRight');
  await expect.poll(async () => Number(await punto.getAttribute('cx'))).toBeGreaterThan(antes);
  await expect(mesa.locator('[data-pieza="otros-tamanos"]')).toHaveAttribute('aria-label', /con 4 MiB gana/u);
});

test('ningún nombre de la gráfica pisa a otro, aunque las tres curvas acaben juntas', async ({ page }) => {
  const mesa = await abrir(page, 'libre', 320, 640);
  await mesa.getByRole('group', { name: 'Tarjetas' }).getByText('2', { exact: true }).click();
  await expect(mesa.locator('.suma-tarjeta')).toHaveCount(2);
  const cajas = await mesa.locator('.suma-marca[data-eje="nombre"]').evaluateAll((nombres) =>
    nombres.map((nombre) => {
      const { top: arriba, bottom: abajo } = nombre.getBoundingClientRect();
      return { arriba, abajo };
    }),
  );
  expect(cajas).toHaveLength(3);
  const huecos = cajas.slice(1).map(({ arriba }, lugar) => arriba - (cajas[lugar]?.abajo ?? Infinity));
  expect(Math.min(...huecos)).toBeGreaterThanOrEqual(-0.5);
});
