import { describe, expect, it } from 'vitest';
import { BIBLIOTECA } from './biblioteca.ts';
import { deEntero, entradasDeFila, filasDe, tablaDe, transistoresDe } from './tabla.ts';

/** Las columnas de salida de una caja, en el orden en que se cuentan las filas. */
const salidas = (id: keyof typeof BIBLIOTECA): readonly string[] =>
  tablaDe(BIBLIOTECA[id].tablero, BIBLIOTECA).map(({ salidas: bits }) =>
    bits.map((bit) => bit ?? '?').join(''),
  );

describe('entradasDeFila', () => {
  it('cuenta en binario, con la primera entrada como cifra que más pesa', () => {
    expect([0, 1, 2, 3].map((fila) => entradasDeFila(['a', 'b'], fila))).toEqual([
      { a: 0, b: 0 },
      { a: 0, b: 1 },
      { a: 1, b: 0 },
      { a: 1, b: 1 },
    ]);
    expect(filasDe(3)).toBe(8);
  });

  it('reparte un entero entre las entradas de una palabra, de la cifra 0 en adelante', () => {
    expect(deEntero('a', 4, 6)).toEqual({ a0: 0, a1: 1, a2: 1, a3: 0 });
  });
});

describe('lo que hace cada caja, medido en sus transistores', () => {
  it.each([
    ['no', ['1', '0']],
    ['nand', ['1', '1', '1', '0']],
    ['nor', ['1', '0', '0', '0']],
    ['y', ['0', '0', '0', '1']],
    ['o', ['0', '1', '1', '1']],
    ['y-al-reves', ['0', '0', '0', '1']],
    ['no-con-resistencia', ['1', '0']],
    ['xor', ['0', '1', '1', '0']],
    ['mitad', ['01', '11', '11', '00']],
    ['semisumador', ['00', '10', '10', '01']],
    ['mux-2', ['0', '0', '0', '1', '1', '0', '1', '1']],
  ] as const)('%s', (id, esperadas) => {
    expect(salidas(id)).toEqual(esperadas);
  });

  it('el sumador completo cuenta cuántas de sus tres entradas valen 1', () => {
    tablaDe(BIBLIOTECA['sumador-completo'].tablero, BIBLIOTECA).forEach(
      ({ entradas, salidas: [s, acarreo] }) => {
        const cuantos = Object.values(entradas).filter((bit) => bit === 1).length;
        expect([s, acarreo]).toEqual([cuantos % 2, cuantos >= 2 ? 1 : 0]);
      },
    );
  });

  it('el decodificador enciende una sola salida, la que dice el número', () => {
    expect(salidas('decodificador-2')).toEqual(['1000', '0010', '0100', '0001']);
  });

  it('el multiplexor de 4 deja pasar la entrada elegida', () => {
    for (const {
      entradas,
      salidas: [s],
    } of tablaDe(BIBLIOTECA['mux-4'].tablero, BIBLIOTECA)) {
      const elegida = (entradas['elige0'] ?? 0) + 2 * (entradas['elige1'] ?? 0);
      expect(s).toBe(entradas[`d${elegida}`]);
    }
  });

  it('el detector de cero solo contesta 1 si las cuatro entradas son 0', () => {
    expect(salidas('cero-4').map(Number)).toEqual(
      Array.from({ length: 16 }, (_, fila) => (fila === 0 ? 1 : 0)),
    );
  });
});

describe('transistoresDe', () => {
  it.each([
    ['no', 2],
    ['no-con-resistencia', 1],
    ['nand', 4],
    ['nor', 4],
    ['y', 6],
    ['o', 6],
    ['xor', 16],
    ['mitad', 16],
    ['semisumador', 18],
    ['sumador-completo', 36],
    ['sumador-8', 288],
  ] as const)('%s tiene %i', (id, cuantos) => {
    expect(transistoresDe(BIBLIOTECA[id].tablero, BIBLIOTECA)).toBe(cuantos);
  });
});
