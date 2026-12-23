/** Las cuentas del visor contra las de la máquina: lo que se espera es lo que imprime el mismo C compilado con GCC 15. */
import { describe, expect, it } from 'vitest';
import {
  alGuardar,
  cabe,
  calcular,
  cambiarSigno,
  comparar,
  elegido,
  entero,
  esComparacion,
  numeroDeDato,
  numeroLiteral,
} from './numeros.ts';
import type { Numero } from './numeros.ts';

const de = (tipo: string, valor: string): Numero => {
  const bytes = { uint8_t: 1, char: 1, int: 4, 'unsigned int': 4, long: 8, uint64_t: 8, float: 4, double: 8 }[
    tipo
  ];
  const numero = numeroDeDato({ tipo, valor, bytes: bytes ?? 0 });
  if (numero === null) throw new Error(`«${valor}» no es un ${tipo}`);
  return numero;
};
const literal = (texto: string): Numero => {
  const numero = numeroLiteral(texto);
  if (numero === null) throw new Error(`«${texto}» no se sabe leer`);
  return numero;
};

describe('las cuentas dan lo que en C', () => {
  it.each<readonly [cuenta: string, a: Numero, signo: string, b: Numero, sale: number | boolean | null]>([
    ['-1 < 1u', entero(-1), '<', literal('1u'), false],
    ['-1 == 0xffffffff', entero(-1), '==', literal('0xffffffff'), true],
    ['-1 < 1', entero(-1), '<', entero(1), true],
    ['(long)-1 < 1u', de('long', '-1'), '<', literal('1u'), true],
    ['3000000000u * 2', literal('3000000000u'), '*', entero(2), 1705032704],
    ['3000000000u * 2L', literal('3000000000u'), '*', literal('2L'), 6000000000],
    ['3000000000 * 2', literal('3000000000'), '*', entero(2), 6000000000],
    ['0u - 1', literal('0u'), '-', entero(1), 4294967295],
    ['(uint8_t)0 - 1', de('uint8_t', '0'), '-', entero(1), -1],
    ['7 / 2', entero(7), '/', entero(2), 3],
    ['-7 / 2', entero(-7), '/', entero(2), -3],
    ['-7 % 2', entero(-7), '%', entero(2), -1],
    ['-7 >> 1', entero(-7), '>>', entero(1), -4],
    ['-8 >> 1u', entero(-8), '>>', literal('1u'), -4],
    ['7 / 2.0', entero(7), '/', literal('2.0'), 3.5],
    ['0.1f == 0.1', literal('0.1f'), '==', literal('0.1'), false],
    ['f == 0.1f', de('float', '0.100000001'), '==', literal('0.1f'), true],
    ['16777216.0f + 1', literal('16777216.0f'), '+', entero(1), 16777216],
    ['16777216.0 + 1', literal('16777216.0'), '+', entero(1), 16777217],
  ])('%s', (_, a, signo, b, sale) => {
    expect(esComparacion(signo) ? comparar(signo, a, b) : calcular(signo, a, b)?.numero).toBe(sale);
  });

  it.each<readonly [por: string, a: Numero, signo: string, b: Numero]>([
    ['un `int` que se pasa no está definido', entero(2147483647), '+', entero(1)],
    ['de un tipo desconocido no se sabe si tiene signo', de('contador', '3'), '>', entero(-1)],
    ['ni cuánto le cabe', de('contador', '2147483647'), '+', entero(1)],
    ['con decimales, tres medios no son uno', de('metros', '3'), '/', entero(2)],
    ['un `float` redondea', de('metros', '16777215'), '+', entero(2)],
    ['ni compara con todas las cifras', de('metros', '16777216'), '==', entero(16777217)],
    ['dividir por cero', entero(1), '/', entero(0)],
    ['`%` con decimales', literal('1.5'), '%', entero(2)],
    ['un entero que aquí no cabe', de('long', '9007199254740993'), '==', de('long', '9007199254740992')],
    [
      'al compararlo con un negativo, un `uint64_t` da una vuelta que aquí no cabe',
      de('uint64_t', '1'),
      '<',
      entero(-1),
    ],
  ])('no contesta si %s', (_, a, signo, b) => {
    expect(esComparacion(signo) ? comparar(signo, a, b) : calcular(signo, a, b)).toBeNull();
  });

  it('un tipo desconocido sí vale para lo que da igual de las dos maneras', () => {
    expect(calcular('+', de('contador', '3'), entero(-1))?.numero).toBe(2);
    expect(comparar('==', de('contador', '3'), entero(-1))).toBe(false);
    expect(calcular('/', de('contador', '6'), entero(2))?.numero).toBe(3);
    // Con decimales no se podría.
    expect(calcular('%', de('contador', '7'), entero(2))?.numero).toBe(1);
  });

  it('cambiar el signo de un `unsigned` también da la vuelta', () => {
    expect(cambiarSigno(literal('1u'))?.numero).toBe(4294967295);
    expect(cambiarSigno(literal('1.5'))?.numero).toBe(-1.5);
    expect(Object.is(cambiarSigno(entero(0))?.numero, 0)).toBe(true);
  });

  it('`c ? a : b` tiene el tipo de las dos ramas, aunque solo use una', () => {
    expect(elegido(entero(-1), literal('1u'))?.numero).toBe(4294967295);
    const conDecimales = elegido(entero(1), literal('2.0'));
    expect(conDecimales === null ? null : calcular('/', conDecimales, entero(2))?.numero).toBe(0.5);
    const sinSaber = elegido(entero(1), null);
    expect(sinSaber === null ? null : calcular('/', sinSaber, entero(2))).toBeNull();
    expect(sinSaber?.numero).toBe(1);
  });
});

describe('lo que queda al guardar', () => {
  it.each<readonly [que: string, valor: Numero, tipo: string, bytes: number, queda: number | null]>([
    ['bool = 2', entero(2), '_Bool', 1, 1],
    ['float = 0.1', literal('0.1'), 'float', 4, Math.fround(0.1)],
    ['double = 0.1', literal('0.1'), 'double', 8, 0.1],
    ['char = 300', entero(300), 'char', 1, null],
    ['int = -2147483648', de('long', '-2147483648'), 'int', 4, -2147483648],
    ['unsigned = -1', entero(-1), 'unsigned int', 4, null],
    ['int = 2.5', literal('2.5'), 'int', 4, null],
    ['metros = 7', entero(7), 'metros', 4, 7],
    ['metros = 16777217', entero(16777217), 'metros', 4, null],
    ['metros = 2.5', literal('2.5'), 'metros', 4, null],
    ['si = 2', entero(2), 'si', 1, null],
    ['long double = 1', entero(1), 'long double', 16, null],
  ])('%s', (_, valor, tipo, bytes, queda) => {
    const guardado = alGuardar(valor, { tipo });
    expect(cabe(guardado, { tipo, bytes }) ? guardado.numero : null).toBe(queda);
  });

  it('un entero de más de 2⁵³ se copia con todas sus cifras', () => {
    const grande = literal('9007199254740993');
    expect(grande.cifras).toBe('9007199254740993');
    expect(cabe(grande, { tipo: 'int64_t', bytes: 8 })).toBe(true);
    expect(cabe(literal('18446744073709551615u'), { tipo: 'int64_t', bytes: 8 })).toBe(false);
    expect(cabe(literal('18446744073709551615u'), { tipo: 'uint64_t', bytes: 8 })).toBe(true);
  });

  it('de un tipo con otro nombre, un número corto que no es justo no se sabe cuál es', () => {
    expect(numeroDeDato({ tipo: 'metros', valor: '0.1', bytes: 4 })).toBeNull();
    expect(numeroDeDato({ tipo: 'real', valor: '0.10000000000000001', bytes: 8 })?.numero).toBe(0.1);
    expect(numeroDeDato({ tipo: 'metros', valor: '4.5', bytes: 4 })?.numero).toBe(4.5);
  });

  it.each(['010', '1.5L', '99999999999999999999'])('%s no se sabe leer', (texto) => {
    expect(numeroLiteral(texto)).toBeNull();
  });
});
