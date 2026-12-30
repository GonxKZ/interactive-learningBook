/** La carrera, contra lo que imprime `perdidas.py`: sin pérdidas tiene que salir igual, y con ellas, casi. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { crearAzar } from '#dominio/azar/azar.ts';
import {
  carreraNueva,
  haAcabado,
  MEDIANAS,
  otraVuelta,
  PERDIDAS,
  TAMANOS,
} from '#dominio/instrumentos/ins-intercalar-flujos/carrera.ts';
import type { Perdida, Tamano } from '#dominio/instrumentos/ins-intercalar-flujos/carrera.ts';

const [PEQUENOS = '', GRANDES = ''] = readFileSync(
  'ejemplos/protocolos-de-la-web/perdidas/resultados.json',
  'utf8',
)
  .replaceAll('\\n', '\n')
  .split('"grandes"');
const IMPRESO: Readonly<Record<Tamano, string>> = { pequenos: PEQUENOS, grandes: GRANDES };

const correrHastaElFinal = (tamano: Tamano, perdida: Perdida, semilla: number): readonly [number, number] => {
  let carrera = carreraNueva(tamano, crearAzar(semilla));
  while (!haAcabado(carrera.seis) || !haAcabado(carrera.una)) carrera = otraVuelta(carrera, tamano, perdida);
  return [carrera.seis.vueltas, carrera.una.vueltas];
};
const mediana = (valores: readonly number[]): number =>
  [...valores].sort((a, b) => a - b)[Math.floor(valores.length / 2)] ?? NaN;

describe.each(TAMANOS)('con recursos %s', (tamano) => {
  it.each(PERDIDAS)('perdiendo %d, las medianas son las que imprime el programa', (perdida) => {
    const tanto = (100 * perdida).toFixed(2).replace('.', ',');
    const [, seis, una] =
      new RegExp(`${tanto} % +(\\d+) vueltas +(\\d+) vueltas`, 'u').exec(IMPRESO[tamano]) ?? [];
    expect(MEDIANAS[tamano][perdida]).toEqual([Number(seis), Number(una)]);
  });
  it('sin pérdidas se tardan esas vueltas justas', () => {
    expect(correrHastaElFinal(tamano, 0, 1)).toEqual(MEDIANAS[tamano][0]);
  });
});

it.each([0.002, 0.005, 0.01, 0.02] as const)(
  'perdiendo %d y con otro azar, la mediana se aparta poco',
  (perdida) => {
    const veces = Array.from({ length: 201 }, (_, i) => correrHastaElFinal('pequenos', perdida, i + 1));
    const [seis, una] = MEDIANAS.pequenos[perdida];
    expect(Math.abs(mediana(veces.map(([suyas]) => suyas)) - seis)).toBeLessThanOrEqual(1);
    expect(Math.abs(mediana(veces.map(([, suyas]) => suyas)) - una) / una).toBeLessThan(0.12);
  },
);
