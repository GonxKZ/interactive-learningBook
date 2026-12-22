import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { BYTES_POR_LINEA, bytesDeLaMemoria, trozosDe, type Disposicion } from './memoria.ts';

const disposicion = fc.constantFrom<Disposicion[]>(
  'estructuras',
  'punteros',
  'separadas',
  'columnas',
  'bloques',
);

/** Las partículas `0…n-1`, repartidas de cualquier manera por los sitios. */
const repartidas = fc.integer({ min: 1, max: 120 }).chain((n) =>
  fc.shuffledSubarray(
    Array.from({ length: n }, (_, id) => id),
    { minLength: n },
  ),
);

test.prop([disposicion, repartidas])('dos trozos no comparten ni un byte, y ninguno se sale', (cual, ids) => {
  const total = bytesDeLaMemoria(cual, ids.length);
  const deQuien = new Set<number>();
  let bytes = 0;
  for (const [sitio, id] of ids.entries()) {
    for (const trozo of trozosDe(cual, ids.length, sitio, id)) {
      bytes += trozo.bytes;
      for (let k = 0; k < trozo.bytes; k += 1) deQuien.add(trozo.direccion + k);
    }
  }
  expect(deQuien.size).toBe(bytes);
  expect(Math.min(...deQuien)).toBeGreaterThanOrEqual(0);
  expect(Math.max(...deQuien)).toBeLessThan(total);
});

test.prop([disposicion, repartidas])('ningún número está partido entre dos líneas', (cual, ids) => {
  for (const [sitio, id] of ids.entries()) {
    for (const { campo, direccion, bytes } of trozosDe(cual, ids.length, sitio, id)) {
      if (campo === 'dibujo') continue;
      const ultimo = direccion + bytes - 1;
      expect(Math.floor(direccion / BYTES_POR_LINEA)).toBe(Math.floor(ultimo / BYTES_POR_LINEA));
    }
  }
});

test.prop([disposicion, fc.integer({ min: 1, max: 20_000 })])(
  'la memoria se cuenta en líneas enteras',
  (cual, n) => {
    expect(bytesDeLaMemoria(cual, n) % BYTES_POR_LINEA).toBe(0);
  },
);
