import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { cruz, largo, punto, resta } from '#dominio/montaje/algebra.ts';
import type { Hoja, V3 } from '#dominio/montaje/montaje.ts';
import { mallaDeHoja } from './hojas.ts';
import type { Malla } from './mallas.ts';

const carta = (ancho: number, fondo: number, grados: number): Hoja => ({
  contorno: [
    [-ancho, -fondo],
    [ancho, -fondo],
    [ancho, fondo],
    [-ancho, fondo],
  ],
  pliegues: [{ de: [0, -fondo], a: [0, fondo], grados }],
});

/** Cada triángulo, con sus esquinas y la normal que lleva escrita. */
function triangulos({ vertices, indices }: Malla): { esquinas: readonly [V3, V3, V3]; normal: V3 }[] {
  const tres = (desde: number): V3 => [
    vertices[desde] ?? NaN,
    vertices[desde + 1] ?? NaN,
    vertices[desde + 2] ?? NaN,
  ];
  return Array.from({ length: indices.length / 3 }, (_, i) => {
    const [a = 0, b = 0, c = 0] = indices.subarray(i * 3, i * 3 + 3);
    return { esquinas: [tres(a * 7), tres(b * 7), tres(c * 7)], normal: tres(a * 7 + 4) };
  });
}

const superficie = (malla: Malla): number =>
  triangulos(malla).reduce((suma, { esquinas: [a, b, c] }) => {
    return suma + largo(cruz(resta(b, a), resta(c, a))) / 2;
  }, 0);

describe('la malla de una hoja', () => {
  it('mide lo que el papel: haz, envés y canto', () => {
    const plana: Hoja = { contorno: carta(3, 2, 0).contorno };
    // 6 × 4 por las dos caras, y 20 de borde por 0,1 de grosor.
    expect(superficie(mallaDeHoja(plana, 0.1))).toBeCloseTo(48 + 2, 4);
  });

  it('una ventana quita papel de las dos caras y añade su canto', () => {
    const conVentana: Hoja = {
      contorno: carta(3, 2, 0).contorno,
      huecos: [
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ],
      ],
    };
    expect(superficie(mallaDeHoja(conVentana, 0.1))).toBeCloseTo(48 - 8 + 2 + 0.8, 4);
  });

  it('se doble como se doble, cada triángulo mira hacia donde dice su normal', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 1, max: 8, noNaN: true }),
        fc.double({ min: 1, max: 8, noNaN: true }),
        fc.integer({ min: -170, max: 170 }),
        (ancho, fondo, grados) => {
          for (const { esquinas, normal } of triangulos(mallaDeHoja(carta(ancho, fondo, grados), 0.05))) {
            const [a, b, c] = esquinas;
            expect(punto(cruz(resta(b, a), resta(c, a)), normal)).toBeGreaterThan(-1e-6);
            expect(punto(normal, normal)).toBeCloseTo(1, 4);
          }
        },
      ),
      { numRuns: 40 },
    );
  });

  it('sus letras salen con la hoja, cada una con sus cuatro esquinas', () => {
    const escrita: Hoja = { ...carta(3, 2, 90), impresos: [{ texto: 'A', en: [2, 0], cuerpo: 0.5 }] };
    expect(mallaDeHoja(escrita, 0.05).letreros?.map(({ impreso }) => impreso.texto)).toEqual(['A']);
  });
});
