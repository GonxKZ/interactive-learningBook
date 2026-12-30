import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { constanteDeTexto, constanteReal, enUtf8, nombreDeIr, nombresLocales } from './ir-llvm.ts';

describe('los nombres del IR', () => {
  it('llevan comillas solo si hace falta', () => {
    expect(nombreDeIr('@', 'f.cuadrado')).toBe('@f.cuadrado');
    expect(nombreDeIr('%', 'n.2.celda')).toBe('%n.2.celda');
    expect(nombreDeIr('@', 'g._x$9')).toBe('@g._x$9');
    expect(nombreDeIr('%', 'año')).toBe('%"año"');
    expect(nombreDeIr('%', '9a')).toBe('%"9a"');
  });

  it('se encuentran dentro de una instrucción', () => {
    expect(nombresLocales('%3 = call i64 @f.a(ptr null, i64 %n.arg, %l.fn %"año.2")')).toEqual([
      ...['%3', '%n.arg', '%l.fn', '%"año.2"'],
    ]);
    expect(nombresLocales('br i1 %1, label %si.1.cierto, label %si.1.fin')).toEqual([
      ...['%1', '%si.1.cierto', '%si.1.fin'],
    ]);
    expect(nombresLocales('ret void')).toEqual([]);
  });
});

describe('las constantes', () => {
  it.each([
    [0, '0.0'],
    [2, '2.0'],
    [-3, '-3.0'],
    [0.5, '0.5'],
    [99_999, '99999.0'],
    [0.0009765625, '0.0009765625'],
    [99_999.9990234375, '99999.9990234375'],
    [-0, '0x8000000000000000'],
    [0.1, '0x3FB999999999999A'],
    [100_000, '0x40F86A0000000000'],
    [-100_000, '0xC0F86A0000000000'],
    [0.00048828125, '0x3F40000000000000'],
    [5e-324, '0x0000000000000001'],
    [Infinity, '0x7FF0000000000000'],
    [NaN, '0x7FF8000000000000'],
  ])('%d se escribe %s', (valor, escrito) => {
    expect(constanteReal(valor)).toBe(escrito);
  });

  it('los textos llevan sus bytes, y los que no se ven o cierran la cadena van en hexadecimal', () => {
    expect(constanteDeTexto('hola')).toBe('{ i64, [4 x i8] } { i64 4, [4 x i8] c"hola" }');
    expect(constanteDeTexto('')).toBe('{ i64, [0 x i8] } { i64 0, [0 x i8] c"" }');
    expect(constanteDeTexto('"\\\n ~\u007f')).toBe(
      '{ i64, [6 x i8] } { i64 6, [6 x i8] c"\\22\\5C\\0A ~\\7F" }',
    );
    expect(constanteDeTexto('ñ€𝛼')).toBe(
      '{ i64, [9 x i8] } { i64 9, [9 x i8] c"\\C3\\B1\\E2\\82\\AC\\F0\\9D\\9B\\BC" }',
    );
  });

  test.prop([fc.string({ unit: 'binary' })])('los bytes son los de UTF-8', (texto) => {
    expect(Array.from(enUtf8(texto))).toEqual(Array.from(Buffer.from(texto)));
  });
});
