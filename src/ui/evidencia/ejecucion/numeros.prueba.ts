/** Las cuentas del visor contra las de la máquina: lo que se espera es lo que imprime el mismo C compilado con GCC 15. */
import { describe, expect, it } from 'vitest';
import {
  alGuardar,
  bytesDe,
  cabe,
  calcular,
  cambiarSigno,
  comparar,
  elegido,
  moldear,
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

  it('si la otra rama puede ser un `float`, un entero grande se redondea y no se sabe a cuál', () => {
    expect(elegido(entero(16777217), de('metros', '3'))).toBeNull();
    expect(elegido(entero(16777217), null)).toBeNull();
    expect(elegido(entero(16777216), de('metros', '3'))?.numero).toBe(16777216);
  });

  it.each<readonly [valor: Numero, tipo: string, queda: number | null]>([
    [literal('3.7'), 'int', 3],
    [literal('-3.7'), 'int', -3],
    [literal('-0.5'), 'int', 0],
    [literal('3e9'), 'int', null],
    [literal('3e9'), 'unsigned', 3e9],
    [literal('300.0'), 'uint8_t', null],
    [entero(-6), 'uint8_t', 250],
    [entero(-6), 'unsigned', 4294967290],
    [entero(200), 'signed char', -56],
    [entero(1), 'double', 1],
    [literal('0.1'), 'float', Math.fround(0.1)],
    [entero(7), '_Bool', 1],
    [entero(7), 'int_fast16_t', null],
    [entero(7), 'metros', null],
  ])('un molde: $1 de %o', (valor, tipo, queda) => {
    const sale = moldear(valor, tipo);
    expect(sale?.numero ?? null).toBe(queda);
    expect(Object.is(sale?.numero, -0)).toBe(false);
  });

  it('después de un molde se cuenta con el tipo nuevo', () => {
    const partido = moldear(entero(7), 'double');
    expect(partido === null ? null : calcular('/', partido, entero(2))?.numero).toBe(3.5);
    const cortado = moldear(literal('7.9'), 'long');
    expect(cortado === null ? null : calcular('/', cortado, entero(2))?.numero).toBe(3);
  });

  it.each([
    ['char', 1],
    ['unsigned short', 2],
    ['uint16_t', 2],
    ['int', 4],
    ['float', 4],
    ['size_t', 8],
    ['long long', 8],
    ['double', 8],
    ['long double', null],
    ['int_fast16_t', null],
    ['struct nodo', null],
  ])('%s ocupa %s', (tipo, bytes) => {
    expect(bytesDe(tipo)).toBe(bytes);
  });
});

describe('lo que queda al guardar', () => {
  it.each<readonly [que: string, valor: Numero, tipo: string, bytes: number, queda: number | null]>([
    ['bool = 2', entero(2), '_Bool', 1, 1],
    ['float = 0.1', literal('0.1'), 'float', 4, Math.fround(0.1)],
    ['double = 0.1', literal('0.1'), 'double', 8, 0.1],
    ['char = 300', entero(300), 'char', 1, 44],
    ['char = 200', entero(200), 'char', 1, -56],
    ['int = -2147483648', de('long', '-2147483648'), 'int', 4, -2147483648],
    ['unsigned = -1', entero(-1), 'unsigned int', 4, 4294967295],
    ['uint8_t = 510', entero(510), 'uint8_t', 1, 254],
    ['uint8_t = 300.0', literal('300.0'), 'uint8_t', 1, null],
    ['uint8_t = metros', de('metros', '300'), 'uint8_t', 1, null],
    ['uint64_t = -1', entero(-1), 'uint64_t', 8, null],
    ['unsigned : 3 = 9', entero(9), 'unsigned int : 3', 1, 1],
    ['int : 3 = 5', entero(5), 'int : 3', 1, -3],
    ['int = 2.5', literal('2.5'), 'int', 4, null],
    ['metros = 7', entero(7), 'metros', 4, 7],
    ['metros = 16777217', entero(16777217), 'metros', 4, null],
    ['metros = 2.5', literal('2.5'), 'metros', 4, null],
    ['si = 2', entero(2), 'si', 1, null],
    ['long double = 1', entero(1), 'long double', 16, null],
  ])('%s', (_, valor, tipo, bytes, queda) => {
    const guardado = alGuardar(valor, { tipo, bytes });
    expect(cabe(guardado, { tipo, bytes }) ? guardado.numero : null).toBe(queda);
  });

  it('uno de Python no se recorta, porque no tiene un tamaño fijo', () => {
    expect(alGuardar(entero(4294967301), { tipo: 'int', bytes: null }).numero).toBe(4294967301);
    expect(alGuardar(entero(4294967301), { tipo: 'int', bytes: 4 }).numero).toBe(5);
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
