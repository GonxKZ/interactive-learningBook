import { describe, expect, it } from 'vitest';
import { Sesion, type OpcionesDeSesion } from './sesion.ts';
import { lineasComoMucho, svgDeLaCaja, svgDeLaMemoria } from './svg.ts';

const CAPAS = { vecinas: true, orden: false };
const estampas = (opciones: Partial<OpcionesDeSesion> = {}): readonly [string, string] => {
  const sesion = new Sesion({
    version: 'P1',
    cuantas: 64,
    semilla: 2026,
    pasos: 1,
    seguida: 37,
    ...opciones,
  });
  return [svgDeLaCaja(sesion, sesion.examinar(), CAPAS), svgDeLaMemoria(sesion, sesion.examinar(), CAPAS)];
};
/** El atributo `d` del trazo de una clase. */
const trazo = (svg: string, clase: string): string =>
  new RegExp(`class="${clase}"[^>]* d="([^"]*)"`, 'u').exec(svg)?.[1] ?? '';

describe('la estampa', () => {
  it('tiene un punto por partícula, donde está cada una', () => {
    const [caja] = estampas({ cuantas: 64, seguida: null, pasos: 0 });
    const d = trazo(caja, 'puntos');
    // Se suman los desplazamientos, como hace el navegador.
    let [x, y] = [0, 0];
    const sitios = [...d.matchAll(/m(-?[\d.]+?) ?(-?(?:\d+\.?\d*|\.\d+))h0/gu)].map(([, dx, dy]) => {
      x += Number(dx);
      y += Number(dy);
      return [x, y] as const;
    });
    const sesion = new Sesion({ version: 'P1', cuantas: 64, semilla: 2026, pasos: 0, seguida: 0 });
    expect(sitios).toHaveLength(64);
    for (const [id, [px, py]] of sitios.entries()) {
      sesion.seguir(id);
      const { particula } = sesion.examinar() ?? {};
      expect(px).toBeCloseTo(((particula?.x ?? 0) / sesion.bufer.lado) * 480, 0);
      expect(py).toBeCloseTo((1 - (particula?.y ?? 0) / sesion.bufer.lado) * 480, 0);
    }
  });

  it('no lleva ningún número que no lo sea', () => {
    for (const cuantas of [1, 2, 64, 1024]) {
      for (const svg of estampas({ cuantas, seguida: 0 })) expect(svg).not.toMatch(/NaN|Infinity|undefined/u);
    }
  });

  it('pesa poco: menos de 60 KB con 64 partículas y de 170 KB con diez mil', () => {
    const pesa = (svgs: readonly string[]): number => svgs.join('').length / 1024;
    expect(pesa(estampas())).toBeLessThan(60);
    expect(pesa(estampas({ version: 'P9', cuantas: 10_000 }))).toBeLessThan(170);
  });

  it('sin seguir a ninguna no señala nada', () => {
    const [caja, memoria] = estampas({ seguida: null });
    expect(caja).not.toMatch(/class="(?:seguida|alcance|celdas|empujes|estela)"/u);
    expect(memoria).not.toMatch(/class="(?:suyos|leidos|leidas)"/u);
  });
});

it('todas las versiones se dibujan a la misma escala, la de la que más ocupa', () => {
  // En P1′, desde el byte 48: 528 bytes de punteros, 63 saltos de 80 y los 64 de la última. Son 5680.
  expect(lineasComoMucho(64)).toBe(Math.ceil(5680 / 64));
});
