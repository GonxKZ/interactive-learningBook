import { expect, test } from 'vitest';
import { cuenta, enTexto, tamano } from './numeros.ts';

test.each([
  [0, '0'],
  [4096, '4096'],
  [16_384, '16\u202F384'],
  [262_144, '262\u202F144'],
  [1_048_576, '1\u202F048\u202F576'],
])('%i se escribe %s', (numero, escrito) => {
  expect(enTexto(numero)).toBe(escrito);
});

test.each([
  [0, '0 bytes'],
  [1, '1 byte'],
  [1000, '1000 bytes'],
  [4096, '4 KiB'],
  [1536, '1536 bytes'],
  [50_331_648, '48 MiB'],
  [4_294_967_296, '4 GiB'],
  [4_398_046_511_104, '4 TiB'],
])('%i bytes se leen «%s»', (bytes, escrito) => {
  expect(tamano(bytes)).toBe(escrito);
});

test('el nombre concuerda con la cantidad', () => {
  expect(cuenta(1, 'bloque', 'bloques')).toBe('1 bloque');
  expect(cuenta(0, 'bloque', 'bloques')).toBe('0 bloques');
  expect(cuenta(12_000, 'bloque', 'bloques')).toBe('12\u202F000 bloques');
});
