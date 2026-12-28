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

interface LoQueSeVe {
  /** Los píxeles que faltan para ver entera la línea en marcha. */
  readonly tapados: number;
  /** Lo que asoma de un renglón cortado, arriba o abajo, en partes de renglón. */
  readonly cortado: number;
}

const loQueSeVe = (banco: Locator): Promise<LoQueSeVe> =>
  banco.locator('.bucle__programa').evaluate((caja) => {
    const { top, bottom } = caja.getBoundingClientRect();
    const lineas = [...caja.querySelectorAll('.bucle__linea')];
    const cajas = lineas.map((una) => una.getBoundingClientRect());
    const renglon = Number.parseFloat(getComputedStyle(lineas[0] ?? caja).lineHeight);
    const actual = caja.querySelector('[data-actual]')?.getBoundingClientRect();
    // Si el programa llega más allá de lo que se ve, el corte tiene que caer entre dos renglones.
    const corte = (sobra: number): number => {
      const parte = Math.max(0, sobra) / renglon;
      return Math.abs(parte - Math.round(parte));
    };
    return {
      tapados: actual === undefined ? 0 : Math.max(0, top - actual.top, actual.bottom - bottom),
      cortado: Math.max(
        corte(top - Math.min(...cajas.map((una) => una.top))),
        corte(Math.max(...cajas.map((una) => una.bottom)) - bottom),
      ),
    };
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
        const { tapados, cortado } = await loQueSeVe(banco);
        expect(tapados, `${escena}, paso ${paso}: la línea en marcha`).toBeLessThan(1);
        expect(cortado, `${escena}, paso ${paso}: los renglones`).toBeLessThan(0.1);
        await pulsar(banco, 'ArrowRight');
      }
    }
  });
}
