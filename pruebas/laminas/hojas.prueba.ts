/** Las hojas de papel de las láminas se pueden hacer con un papel: ni se estiran, ni se atraviesan, ni tapan ventanas. */
import { describe, expect, it } from 'vitest';
import {
  LECTORES,
  montaje as quienPuedeLeer,
} from '../../contenido/laminas/lam-quien-puede-leer-este-objeto/montaje.ts';
import type { Hoja } from '#dominio/montaje/montaje.ts';
import { defectosDeHoja } from '#dominio/papel/defectos.ts';

interface ConHoja {
  readonly id: string;
  readonly forma: string;
  readonly grosor?: number;
  readonly hoja?: Hoja;
}
/** El motor pinta sin grosor la hoja que no lo dice; para mirar sus dobleces hace falta alguno. */
const PAPEL_FINO = 0.02;

const defectosDe = (solidos: readonly ConHoja[]) =>
  solidos.flatMap(({ id, hoja, grosor = PAPEL_FINO }) =>
    hoja === undefined ? [] : defectosDeHoja(hoja, grosor).map((defecto) => ({ id, ...defecto })),
  );

describe('quién puede leer este objeto', () => {
  it.each(['c', 'cpp'] as const)('con la hoja de %s de pie, esté quien esté leyendo', (norma) => {
    for (const lector of [null, ...LECTORES]) {
      const { solidos } = quienPuedeLeer({ norma, lector, llegada: 0.5 });
      expect(solidos.some((solido) => solido.forma === 'hoja')).toBe(true);
      expect(defectosDe(solidos)).toEqual([]);
    }
  });
});
