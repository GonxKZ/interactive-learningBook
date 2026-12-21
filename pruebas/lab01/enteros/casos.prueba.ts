/** Los casos del contraste: que las tandas al azar no repitan lo que ya se ha probado entero. */
import { describe, expect, it } from 'vitest';
import { gruposDeLenguaje, gruposDeMaquina, type CasoDeMaquina } from './casos.ts';

describe('los casos al azar', () => {
  it('dejan fuera los 8 bits y los valores frontera', () => {
    const grupos = [
      ...[...gruposDeMaquina(1n, 3, 'al-azar')].map(({ anchura, casos }) => ({
        anchura,
        casos: casos.length,
      })),
      ...[...gruposDeLenguaje(1n, 3, 'al-azar')].map(({ tipoA, casos }) => ({
        anchura: tipoA.anchura,
        casos: casos.length,
      })),
    ];
    expect(new Set(grupos.map(({ anchura }) => anchura))).toEqual(new Set([16, 32, 64]));
    expect(new Set(grupos.map(({ casos }) => casos))).toEqual(new Set([3]));
  });

  it('cambian con la semilla y se repiten con la misma', () => {
    const primeros = (semilla: bigint): readonly CasoDeMaquina[] =>
      [...gruposDeMaquina(semilla, 3, 'al-azar')].flatMap(({ casos }) => casos);
    expect(primeros(1n)).toEqual(primeros(1n));
    expect(primeros(1n)).not.toEqual(primeros(2n));
  });
});
