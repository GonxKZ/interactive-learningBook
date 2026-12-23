import { describe, expect, test } from 'vitest';
import { bloquesQueGasta, mayorArchivo, primerTrozoDe, rutaDelTrozo, trozoDe } from './geometria.ts';

const KIB = 1024;

describe('por dónde se llega a cada trozo', () => {
  test.each([
    [0, 0, [0]],
    [11, 0, [11]],
    [12, 1, [0]],
    [1035, 1, [1023]],
    [1036, 2, [0, 0]],
    [1037, 2, [0, 1]],
    [2060, 2, [1, 0]],
    [1036 + 1024 * 1024 - 1, 2, [1023, 1023]],
    [1036 + 1024 * 1024, 3, [0, 0, 0]],
    [1036 + 1024 * 1024 + 1024 * 1024 * 1024 - 1, 3, [1023, 1023, 1023]],
  ])('con bloques de 4 KiB, el trozo %i usa el nivel %i', (trozo, nivel, indices) => {
    expect(rutaDelTrozo(trozo, 4 * KIB)).toEqual({ nivel, indices });
  });

  test('con bloques de 1 KiB los niveles llegan antes', () => {
    expect(rutaDelTrozo(267, KIB)).toEqual({ nivel: 1, indices: [255] });
    expect(rutaDelTrozo(268, KIB)).toEqual({ nivel: 2, indices: [0, 0] });
  });

  test('más allá del triple no hay camino', () => {
    expect(rutaDelTrozo(12 + 1024 + 1024 ** 2 + 1024 ** 3, 4 * KIB)).toBeNull();
    expect(rutaDelTrozo(-1, 4 * KIB)).toBeNull();
    expect(rutaDelTrozo(0.5, 4 * KIB)).toBeNull();
  });

  test('cada nivel empieza donde acaba el anterior', () => {
    expect([0, 1, 2, 3].map((nivel) => primerTrozoDe(nivel, 4 * KIB))).toEqual([0, 12, 1036, 1_049_612]);
  });

  test('el camino se puede deshacer', () => {
    expect(trozoDe({ nivel: 2, indices: [1, 0] }, 4 * KIB)).toBe(2060);
  });
});

describe('el archivo más grande', () => {
  test.each([
    [KIB, 17_247_252_480],
    [2 * KIB, 275_415_851_008],
    [4 * KIB, 4_402_345_721_856],
  ])('con bloques de %i bytes', (bloque, bytes) => {
    expect(mayorArchivo(bloque)).toBe(bytes);
  });
});

test.each([
  [0, 0, 0],
  [1, 1, 0],
  [49_152, 12, 0],
  [49_153, 13, 1],
  [4_243_456, 1036, 1],
  [4_243_457, 1037, 3],
  [8_437_760, 2060, 3],
  [8_437_761, 2061, 4],
])('un archivo de %i bytes gasta %i bloques de datos y %i de punteros', (bytes, datos, punteros) => {
  expect(bloquesQueGasta(bytes, 4 * KIB)).toEqual({ datos, punteros });
});

test('al estrenar el puntero triple hacen falta tres bloques de punteros más', () => {
  const lleno = (12 + 256 + 256 ** 2) * KIB;
  expect(bloquesQueGasta(lleno, KIB)).toEqual({ datos: 65_804, punteros: 1 + 257 });
  expect(bloquesQueGasta(lleno + 1, KIB)).toEqual({ datos: 65_805, punteros: 1 + 257 + 3 });
});
