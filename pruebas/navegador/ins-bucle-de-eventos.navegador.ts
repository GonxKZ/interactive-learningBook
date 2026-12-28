/**
 * El bucle de eventos en Chrome. En un teléfono el programa no cabe entero, y tiene que correrse solo: la línea que se
 * ejecuta se ve siempre, y ningún renglón sale cortado.
 */
import { expect, test } from '@playwright/test';
import type { Locator } from '@playwright/test';
import { abrirLamina, mideSiempreLoMismo, PAGINAS, pulsar } from '../laboratorio/lamina.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(300_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-bucle-de-eventos/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const ESCENAS = ['letras', 'dos-cadenas', 'dos-que-esperan', 'sin-fin'];

/** Lo que asoma de la línea en marcha y de la última que se ve: 1 si se ven enteras. */
const loQueSeVe = (banco: Locator): Promise<readonly number[]> =>
  banco.locator('.bucle__programa').evaluate((caja) => {
    const { top, bottom } = caja.getBoundingClientRect();
    const parte = (linea: Element): number => {
      const suya = linea.getBoundingClientRect();
      return Math.max(0, Math.min(bottom, suya.bottom) - Math.max(top, suya.top)) / suya.height;
    };
    const actual = caja.querySelector('[data-actual]');
    const asoman = [...caja.querySelectorAll('.bucle__linea')].map(parte).filter((una) => una > 0.02);
    return [actual === null ? 1 : parte(actual), Math.min(...asoman)];
  });

for (const medida of PAGINAS) {
  test(`a ${medida.ventana} píxeles la línea en marcha se ve en todos los pasos, y el dibujo no cambia de alto`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    for (const escena of ESCENAS) {
      const banco = await abrirLamina(page, sitio?.url ?? '', escena, medida);
      await mideSiempreLoMismo(banco, '.bucle', medida.alto);
      await pulsar(banco, 'Home');
      const pasos = Number(await banco.getByRole('slider').last().getAttribute('max'));
      for (let paso = 0; paso <= pasos; paso += 1) {
        for (const visto of await loQueSeVe(banco))
          expect(visto, `${escena}, paso ${paso}`).toBeGreaterThan(0.95);
        await pulsar(banco, 'ArrowRight');
      }
    }
  });
}
