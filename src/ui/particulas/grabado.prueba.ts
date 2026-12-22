import { describe, expect, it } from 'vitest';
import { crearBufer, escribirParticula } from '#dominio/particulas/bufer.ts';
import { crearEstadoInicial } from '#dominio/particulas/modelo.ts';
import { planoDeLaCaja } from './geometria.ts';
import { contornoDe, grabar } from './grabado.ts';

const plano = planoDeLaCaja({ x: 0, y: 0, ancho: 100, alto: 100 }, 1);
const trama = { entreRayas: 5, entrePuntos: 5 };
/** Una sola partícula, en el sitio que se diga de una caja de lado 1. */
const unaEn = (x: number, y: number) => {
  const bufer = crearBufer(crearEstadoInicial(1, 0));
  escribirParticula(bufer, 0, { x, y, vx: 0, vy: 0 });
  return bufer;
};

describe('el grabado', () => {
  it('tiene una raya por fila, de pared a pared', () => {
    const { rayas, marcadas } = grabar(plano, unaEn(0.5, 0.5), null, trama);
    expect(rayas).toHaveLength(20);
    expect(marcadas).toEqual([]);
    for (const [fila, { x, y, medios }] of rayas.entries()) {
      expect(x).toBe(0);
      expect(Math.abs(y - (fila * 5 + 2.5))).toBeLessThan(0.1);
      expect(medios).toHaveLength(21);
    }
  });

  it('cuatro rayas seguidas caen cada una en una fracción de píxel distinta, y así el degradado no hace escalones', () => {
    const { rayas } = grabar(plano, unaEn(0.5, 0.5), null, trama);
    for (let fila = 0; fila + 4 <= rayas.length; fila += 1) {
      const fracciones = rayas.slice(fila, fila + 4).map(({ y }) => y % 0.25);
      expect(new Set(fracciones).size).toBe(4);
    }
  });

  it('engorda donde está la partícula y se queda fina lejos de ella', () => {
    const { rayas } = grabar(plano, unaEn(0.25, 0.75), null, trama);
    // y = 0,75 está a 25 píxeles del borde de arriba, y x = 0,25 a 25 del izquierdo.
    const cerca = rayas[4]?.medios[5] ?? 0;
    const lejos = rayas[19]?.medios[20] ?? 0;
    expect(cerca).toBeGreaterThan(5 * lejos);
    expect(Math.max(...rayas.flatMap(({ medios }) => medios))).toBe(cerca);
  });

  it('por muchas que se junten, dos rayas no llegan a tocarse', () => {
    const bufer = crearBufer(crearEstadoInicial(400, 1));
    for (let i = 0; i < 400; i += 1) escribirParticula(bufer, i, { x: 0.5, y: 0.5, vx: 0, vy: 0 });
    const { rayas } = grabar(plano, bufer, null, trama);
    for (const { medios } of rayas) for (const medio of medios) expect(2 * medio).toBeLessThan(5);
  });

  it('donde mandan las marcadas, la raya cambia de tinta sin dejar hueco', () => {
    const { rayas, marcadas } = grabar(plano, unaEn(0.5, 0.5), new Uint8Array([1]), trama);
    expect(marcadas.length).toBeGreaterThan(0);
    const deLaFila = [...rayas, ...marcadas]
      .filter(({ y }) => Math.round(y - 0.5) === 52)
      .toSorted((a, b) => a.x - b.x);
    expect(deLaFila[0]?.x).toBe(0);
    for (const [k, { x }] of deLaFila.entries()) {
      const anterior = deLaFila[k - 1];
      if (anterior !== undefined) expect(x).toBe(anterior.x + (anterior.medios.length - 1) * 5);
    }
    const ultimo = deLaFila.at(-1);
    expect((ultimo?.x ?? 0) + ((ultimo?.medios.length ?? 0) - 1) * 5).toBe(100);
  });

  it('el contorno va por arriba y vuelve por abajo', () => {
    expect(contornoDe({ x: 10, y: 20, entrePuntos: 4, medios: [1, 2] })).toEqual([
      [10, 19],
      [14, 18],
      [14, 22],
      [10, 21],
    ]);
  });
});
