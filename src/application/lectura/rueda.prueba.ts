import { describe, expect, it } from 'vitest';
import { girar, RUEDA_QUIETA } from './rueda.ts';
import type { Rueda } from './rueda.ts';

type Aviso = readonly [cuando: number, fuerza: number];

/** En qué momentos se pasa una hoja. */
function pasadas(avisos: readonly Aviso[]): readonly number[] {
  let rueda: Rueda = RUEDA_QUIETA;
  return avisos.flatMap(([cuando, fuerza]) => {
    const { pasa, ...sigue } = girar(rueda, fuerza, cuando);
    rueda = sigue;
    return pasa ? [cuando] : [];
  });
}

/** Un empujón de trackpad: sube deprisa y luego se apaga, un aviso cada 16 ms. */
const empujon = (desde: number, dura: number, cima = 80): readonly Aviso[] =>
  Array.from({ length: Math.floor(dura / 16) }, (_, i) => [
    desde + 16 * i,
    i < 4 ? (cima * (i + 1)) / 4 : cima * Math.exp((-4.2 * 16 * (i - 3)) / dura),
  ]);

describe('una rueda de ratón', () => {
  it('pasa una hoja por muesca, si van separadas', () => {
    expect(
      pasadas([
        [0, 120],
        [141, 120],
        [282, 120],
      ]),
    ).toEqual([0, 141, 282]);
  });

  it('un giro de varias muescas seguidas pasa una', () => {
    expect(
      pasadas([
        [0, 120],
        [140, 120],
        [280, 120],
      ]),
    ).toEqual([0]);
  });

  it('si no para de girar, sigue pasando hojas, más despacio', () => {
    const avisos = Array.from({ length: 41 }, (_, i): Aviso => [50 * i, 120]);
    expect(pasadas(avisos)).toEqual([0, 850, 1700]);
  });
});

describe('un trackpad', () => {
  it('un empujón pasa una sola hoja, dure lo que dure la inercia', () => {
    for (const dura of [300, 900, 1800, 3000]) expect(pasadas(empujon(1000, dura))).toEqual([1000]);
  });

  it('un empujón dado encima de la inercia del anterior pasa otra', () => {
    const primero = empujon(0, 1800).filter(([cuando]) => cuando < 700);
    expect(pasadas([...primero, ...empujon(720, 900)])).toEqual([0, 752]);
  });

  it('tras un silencio, pasa otra aunque el nuevo sea más flojo', () => {
    expect(pasadas([...empujon(0, 400), ...empujon(600, 400, 30)])).toEqual([0, 600]);
  });

  it('un roce no pasa nada, y el empujón que lo sigue, sí', () => {
    expect(
      pasadas([
        [0, 3.9],
        [16, 1],
        [32, 4],
        [48, 60],
      ]),
    ).toEqual([32]);
  });

  it('el temblor del final de la inercia no es otro empujón', () => {
    expect(
      pasadas([
        [0, 40],
        [100, 20],
        [200, 6],
        [310, 1],
        [400, 12],
        [500, 2],
        [600, 12],
      ]),
    ).toEqual([0]);
  });

  it('remontar antes de tiempo es el mismo empujón', () => {
    expect(
      pasadas([
        [0, 40],
        [100, 2],
        [200, 39],
        [300, 39],
        [301, 39],
      ]),
    ).toEqual([0, 301]);
  });
});
