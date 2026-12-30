/** El ejecutor en Chrome: la última línea se lee sin tener que buscarla, y avisar de más está entre las acciones. */
import { expect, test } from '@playwright/test';
import { abrirLamina, mideSiempreLoMismo, PAGINAS, pieza, pulsar } from '../laboratorio/lamina.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(300_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-poll-y-despertar/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const medida of PAGINAS) {
  test(`a ${medida.ventana} píxeles se lee hasta la última línea, y el dibujo no cambia de alto`, async ({
    page,
  }) => {
    const banco = await abrirLamina(page, sitio?.url ?? '', 'dos-tareas', medida);
    await mideSiempreLoMismo(banco, '.despertar', medida.alto);
    await expect(pieza(banco, 'salida/5')).toHaveText('no queda nada por hacer');
    const tapados = await banco.locator('.despertar').evaluate((dibujo) => {
      const ultima = dibujo.querySelector('[data-pieza="salida/5"]')?.getBoundingClientRect();
      const { top, bottom } = dibujo.getBoundingClientRect();
      return ultima === undefined ? Infinity : Math.max(0, top - ultima.top, ultima.bottom - bottom);
    });
    expect(tapados).toBeLessThan(1);
  });
}

test('dos avisos seguidos son dos preguntas más, como dice la solución del ejercicio', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'dos-tareas');
  await pulsar(banco, 'ArrowRight', 4);
  for (let vez = 0; vez < 2; vez += 1) await banco.getByRole('button', { name: 'Avisar al huevo' }).click();
  await pulsar(banco, 'End');
  await expect(pieza(banco, 'futuro-2')).toContainText('×4');
  await expect(pieza(banco, 'futuro-1')).toContainText('×2');
});
