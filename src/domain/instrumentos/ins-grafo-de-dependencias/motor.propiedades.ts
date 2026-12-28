import { fc, it } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { PasoDado } from './historia.ts';
import { choquesDe, cicloDe, enSerie, escribirPaso, leerHistoria } from './historia.ts';
import { mesaDelGrafo } from './instrumento.ts';

probarAccionesDelLector(
  mesaDelGrafo,
  fc.record({ tipo: fc.constant('dar' as const), tx: fc.integer({ min: 0, max: 5 }) }),
);

const CUANTAS = 3;
const historia = fc.array(
  fc.record<PasoDado>({
    op: fc.constantFrom('r', 'w'),
    tx: fc.integer({ min: 1, max: CUANTAS }),
    dato: fc.constantFrom('A', 'B', 'C'),
  }),
  { minLength: 1, maxLength: 9 },
);

/** Todas las maneras de poner tres en fila. */
const FILAS = [
  [1, 2, 3],
  [1, 3, 2],
  [2, 1, 3],
  [2, 3, 1],
  [3, 1, 2],
  [3, 2, 1],
];

describe('el orden en serie', () => {
  it.prop([historia])('existe justo cuando alguna de las seis filas respeta todos los choques', (pasos) => {
    const valen = FILAS.filter((fila) =>
      choquesDe(pasos).every(({ antes, despues }) => {
        const [uno, otro] = [pasos[antes], pasos[despues]];
        return fila.indexOf(uno?.tx ?? 0) < fila.indexOf(otro?.tx ?? 0);
      }),
    );
    expect(enSerie(CUANTAS, pasos) !== null).toBe(valen.length > 0);
    expect(cicloDe(CUANTAS, pasos) === null).toBe(valen.length > 0);
  });
  it.prop([historia])('una historia escrita se lee igual', (pasos) => {
    expect(leerHistoria(pasos.map(escribirPaso).join(' '))).toEqual(pasos);
  });
  it('la del ejercicio tiene dos flechas seguidas y ningún ciclo', () => {
    const pasos = leerHistoria('r1(A) r2(B) w2(A) w3(B)') ?? [];
    expect(choquesDe(pasos)).toHaveLength(2);
    expect(enSerie(3, pasos)).toEqual([1, 2, 3]);
  });
  it('la de las escrituras ciegas tiene el ciclo que dice el capítulo', () => {
    expect(cicloDe(3, leerHistoria('r1(A) w2(A) w1(A) w3(A)') ?? [])).toEqual([1, 2, 1]);
  });
});
