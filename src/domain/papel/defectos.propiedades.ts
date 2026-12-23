/** Lo que `defectosDeHoja` promete para cualquier hoja, y no solo para las de sus ejemplos. */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Pliegue } from '../montaje/montaje.ts';
import { defectosDeHoja } from './defectos.ts';
import type { Plano } from './doblar.ts';

const GROSOR = 0.02;
const rectangulo = (x0: number, z0: number, x1: number, z1: number): readonly Plano[] => [
  [x0, z0],
  [x1, z0],
  [x1, z1],
  [x0, z1],
];
const enX = (x: number, grados: number): Pliegue => ({ de: [x, 4], a: [x, 0], grados });
const ANCHO_DE_PANO = 1;

describe('defectosDeHoja', () => {
  it('no encuentra nada en un biombo, por muchos paños que tenga', () => {
    fc.assert(
      fc.property(fc.array(fc.integer({ min: 10, max: 120 }), { minLength: 1, maxLength: 5 }), (giros) => {
        const largo = (giros.length + 1) * ANCHO_DE_PANO;
        const pliegues = giros.map((grados, i) =>
          enX(largo - (i + 1) * ANCHO_DE_PANO, i % 2 === 0 ? grados : -grados),
        );
        expect(defectosDeHoja({ contorno: rectangulo(0, 0, largo, 4), pliegues }, GROSOR)).toEqual([]);
      }),
    );
  });

  it('dice lo mismo de una hoja puesta en otro sitio', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -20, max: 20 }),
        fc.integer({ min: -20, max: 20 }),
        fc.constantFrom(90, 180, 200),
        (dx, dz, grados) => {
          const mover = ([x, z]: Plano): Plano => [x + dx, z + dz];
          const hoja = (lugar: (p: Plano) => Plano) => ({
            contorno: rectangulo(0, 0, 6, 4).map(lugar),
            huecos: [rectangulo(0, 1, 1, 2).map(lugar)],
            pliegues: [{ de: lugar([3, 4]), a: lugar([3, 0]), grados }],
          });
          const aqui = defectosDeHoja(
            hoja((p) => p),
            GROSOR,
          );
          const alli = defectosDeHoja(hoja(mover), GROSOR);
          expect(alli.map(({ que }) => que)).toEqual(aqui.map(({ que }) => que));
          expect(aqui.map(({ que }) => que)).toContain('una ventana toca a otra o al borde');
        },
      ),
    );
  });

  it('avisa siempre que un segundo doblez pise la franja del primero sin cruzarlo fuera del papel', () => {
    fc.assert(
      fc.property(fc.double({ min: 0.5, max: 3.5, noNaN: true }), (z) => {
        const pliegues: readonly Pliegue[] = [enX(3, 90), { de: [0, z], a: [6, z], grados: 90 }];
        const defectos = defectosDeHoja({ contorno: rectangulo(0, 0, 6, 4), pliegues }, GROSOR);
        expect(defectos.map(({ que }) => que)).toContain('el papel se estira');
      }),
    );
  });
});
