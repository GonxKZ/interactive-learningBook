import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { camaraDe, proyectar } from '../montaje/camara.ts';
import type { V3 } from '../montaje/montaje.ts';
import { encuadrar } from './encuadre.ts';

const PAPEL = { ancho: 1240, alto: 404 };
const cubo: readonly V3[] = [-1, 1].flatMap((x) => [0, 2].flatMap((y) => [-1, 1].map((z): V3 => [x, y, z])));
const coordenada = fc.double({ min: -500, max: 500, noNaN: true });
const nube = fc.array(fc.tuple(coordenada, coordenada, coordenada), { minLength: 2, maxLength: 20 });

/** Lo que se sale del centro el punto que más, en partes del hueco: con 1, llega justo al borde. */
function loQueLlega(puntos: readonly V3[], pose: NonNullable<ReturnType<typeof encuadrar>>, hueco: number) {
  const camara = camaraDe(pose, PAPEL);
  const vistos = puntos.map((p) => proyectar(camara, p));
  return {
    delante: vistos.every(({ fondo }) => fondo > 0),
    ancho: Math.max(...vistos.map(({ x }) => (Math.abs(x - 0.5) * 2) / hueco)),
    alto: Math.max(...vistos.map(({ y }) => (Math.abs(y - 0.5) * 2) / hueco)),
  };
}

describe('encuadrar', () => {
  it('sin puntos no hay nada que encuadrar', () => {
    expect(encuadrar([], { grados: 0, altura: 30 }, PAPEL, { ancho: 1, alto: 1 })).toBeNull();
  });

  it('se acerca hasta que lo que más ocupa llega justo al borde del hueco', () => {
    const pose = encuadrar(cubo, { grados: -20, altura: 40 }, PAPEL, { ancho: 0.5, alto: 0.5 });
    if (pose === null) throw new Error('Un cubo se puede encuadrar');
    const { delante, ancho, alto } = loQueLlega(cubo, pose, 0.5);
    expect(delante).toBe(true);
    // En un papel apaisado manda el alto.
    expect(alto).toBeCloseTo(1, 6);
    expect(ancho).toBeLessThan(1);
    expect(pose).toMatchObject({ grados: -20, altura: 40 });
  });

  it('todo cabe en el hueco y algo llega al borde, desde cualquier sitio', () => {
    fc.assert(
      fc.property(
        nube,
        fc.integer({ min: -180, max: 180 }),
        fc.integer({ min: 0, max: 89 }),
        fc.double({ min: 0.2, max: 1, noNaN: true }),
        (puntos, grados, altura, hueco) => {
          const pose = encuadrar(puntos, { grados, altura }, PAPEL, { ancho: hueco, alto: hueco });
          if (pose === null) throw new Error('Con puntos siempre hay cámara');
          // Un punto suelto en el ojo no se ve de ningún tamaño.
          fc.pre(puntos.every((p) => proyectar(camaraDe(pose, PAPEL), p).fondo > 1e-3));
          const { ancho, alto } = loQueLlega(puntos, pose, hueco);
          expect(Math.max(ancho, alto)).toBeCloseTo(1, 4);
        },
      ),
    );
  });
});
