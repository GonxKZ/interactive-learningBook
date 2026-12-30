import { describe, expect, it } from 'vitest';
import { literalEnC } from './literal.ts';
import type { Tipo } from './tipos.ts';

const casos = (tipo: Tipo, ...parejas: readonly (readonly [string, string | null])[]): void => {
  for (const [texto, enC] of parejas) expect(literalEnC(tipo, texto), `${tipo} ${texto}`).toBe(enC);
};

describe('lo que hay que escribir en C para guardar esos bits', () => {
  it('los enteros van en decimal, o en su base sin separadores', () => {
    casos(
      'uint32_t',
      ['65.504', '65504'],
      ['65 504', '65504'],
      ['65_504', '65504'],
      ['010', '10'],
      [' 0x12AB_34CD ', '0x12ab34cd'],
      ['0x0123 4567', '0x01234567'],
      ['0b1010_0101', '0b10100101'],
      ['+7', '7'],
      ['0', '0'],
      ['1,5', null],
      ['', null],
    );
    casos(
      'uint64_t',
      ['0x7fffffffffffffff', '0x7fffffffffffffff'],
      ['9223372036854775807', '9223372036854775807'],
    );
    casos(
      'uint64_t',
      ['9223372036854775808', '9223372036854775808u'],
      ['18446744073709551615', '18446744073709551615u'],
    );
  });

  it('un patrón que con signo es negativo se escribe como ese número', () => {
    casos('int8_t', ['0xff', '-1'], ['0x7f', '0x7f'], ['−2', '-2'], ['-128', '-128'], ['0b10000000', '-128']);
    casos('int64_t', ['-9223372036854775808', 'INT64_MIN'], ['0x8000000000000000', 'INT64_MIN']);
    casos('int64_t', ['-9223372036854775807', '-9223372036854775807']);
  });

  it('un `float` lleva el decimal más corto y una `f`', () => {
    casos(
      'float',
      ['1', '1.0f'],
      ['0,1', '0.1f'],
      ['−2,5', '-2.5f'],
      ['-0', '-0.0f'],
      ['0', '0.0f'],
      ['0x01234567', '2.9988165e-38f'],
      ['1.0000000596046447753906250000001', '1.0000001f'],
      ['65504', '65504.0f'],
      ['16777216', '16777216.0f'],
      ['0,00001', '0.00001f'],
      ['0,000001', '1.0e-6f'],
      ['1e-45', '1.0e-45f'],
      ['1e16', '1.0e16f'],
      ['1e15', '1000000000000000.0f'],
    );
  });

  it('un `double` no lleva nada detrás', () => {
    casos(
      'double',
      ['1', '1.0'],
      ['0,1', '0.1'],
      ['-0', '-0.0'],
      ['0x3ff0000000000000', '1.0'],
      ['1e300', '1.0e300'],
    );
  });

  it('los infinitos y `NaN` tienen nombre, y los demás `NaN` no se pueden escribir', () => {
    casos('float', ['inf', 'INFINITY'], ['-infinito', '-INFINITY'], ['NaN', 'NAN'], ['-nan', '-NAN']);
    casos('float', ['0x7fc00000', 'NAN'], ['0x7f800001', null], ['0xffc00001', null]);
    casos('double', ['0x7ff8000000000000', 'NAN'], ['0x7ff8000000000001', null]);
  });
});
