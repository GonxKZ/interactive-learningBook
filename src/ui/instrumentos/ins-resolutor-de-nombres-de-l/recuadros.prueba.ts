import { describe, expect, it } from 'vitest';
import { motorDeNombres, PROGRAMAS } from '#dominio/lenguaje-l/index.ts';
import { elDeLaLinea, recuadrar } from './recuadros.ts';
import type { Recuadro } from './recuadros.ts';

const de = (fuente: string): readonly Recuadro[] =>
  recuadrar(motorDeNombres.iniciar({ fuente }).guion, fuente.trimEnd().split('\n').length);
const escribir = ({ nivel, desde, hasta, dentro }: Recuadro): readonly string[] => [
  `${nivel}: ${desde} a ${hasta}`,
  ...dentro.flatMap(escribir),
];

const PROGRAMA = `sea a = 1;
fn f(n: Ent) {
    si n > 0 {
        g(a);
        g(n);
    }
    para i en 0..n { g(i); }
}
fn g(x: Ent) { sea y = x; }
`;

describe('recuadrar', () => {
  it('rodea las líneas de cada ámbito, y deja fuera la cabecera y las llaves', () => {
    expect(de(PROGRAMA).flatMap(escribir)).toEqual([
      '0: 0 a 9',
      '1: 1 a 9',
      '2: 3 a 7',
      '3: 4 a 5',
      '3: 7 a 7',
      '2: 9 a 9',
    ]);
  });

  it.each(Object.entries(PROGRAMAS))(
    'en %s, cada uno cabe en el que lo rodea, y dos hermanos no se pisan',
    (_, fuente) => {
      const revisar = ({ desde, hasta, dentro }: Recuadro): void => {
        expect(hasta).toBeGreaterThanOrEqual(desde);
        dentro.forEach((uno, i) => {
          expect(uno.desde).toBeGreaterThanOrEqual(desde);
          expect(uno.hasta).toBeLessThanOrEqual(hasta);
          expect(uno.desde).toBeGreaterThan(dentro[i - 1]?.hasta ?? -1);
          revisar(uno);
        });
      };
      de(fuente).forEach(revisar);
    },
  );
});

it('el de una línea es el de más adentro', () => {
  const recuadros = de(PROGRAMA);
  expect([1, 2, 3, 4, 6, 7, 9].map((linea) => elDeLaLinea(recuadros, linea)?.nivel)).toEqual([
    1, 1, 2, 3, 2, 3, 2,
  ]);
});
