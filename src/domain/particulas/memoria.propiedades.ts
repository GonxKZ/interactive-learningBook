import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import {
  BYTES_POR_LINEA,
  bytesDeLasParticulas,
  lecturaDe,
  PRINCIPIOS,
  trozosDe,
  type Disposicion,
  type Memoria,
} from './memoria.ts';

const disposicion = fc.constantFrom<Disposicion[]>(
  'estructuras',
  'punteros',
  'separadas',
  'columnas',
  'bloques',
);

const principio = fc.constantFrom(...PRINCIPIOS);

/** Las partículas `0…n-1`, repartidas de cualquier manera por los sitios. */
const repartidas = fc.integer({ min: 1, max: 120 }).chain((n) =>
  fc.shuffledSubarray(
    Array.from({ length: n }, (_, id) => id),
    { minLength: n },
  ),
);

test.prop([disposicion, principio, repartidas])(
  'dos trozos no comparten ni un byte, y ninguno se sale',
  (cual, desde, ids) => {
    const memoria: Memoria = { disposicion: cual, cuantas: ids.length, principio: desde };
    const total = bytesDeLasParticulas(memoria);
    const deQuien = new Set<number>();
    let bytes = 0;
    for (const [sitio, id] of ids.entries()) {
      for (const trozo of trozosDe(memoria, sitio, id)) {
        bytes += trozo.bytes;
        for (let k = 0; k < trozo.bytes; k += 1) deQuien.add(trozo.direccion + k);
      }
    }
    expect(deQuien.size).toBe(bytes);
    expect(Math.min(...deQuien)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...deQuien)).toBeLessThan(total);
  },
);

test.prop([disposicion, principio, repartidas])(
  'ningún número está partido entre dos líneas',
  (cual, desde, ids) => {
    const memoria: Memoria = { disposicion: cual, cuantas: ids.length, principio: desde };
    for (const [sitio, id] of ids.entries()) {
      for (const { campo, direccion, bytes } of trozosDe(memoria, sitio, id)) {
        if (campo === 'dibujo') continue;
        const ultimo = direccion + bytes - 1;
        expect(Math.floor(direccion / BYTES_POR_LINEA)).toBe(Math.floor(ultimo / BYTES_POR_LINEA));
      }
    }
  },
);

test.prop([disposicion, principio, fc.integer({ min: 1, max: 20_000 })])(
  'la memoria se cuenta en líneas enteras, y no sobra ninguna',
  (cual, desde, cuantas) => {
    const memoria: Memoria = { disposicion: cual, cuantas, principio: desde };
    const total = bytesDeLasParticulas(memoria);
    expect(total % BYTES_POR_LINEA).toBe(0);
    // En los bloques, lo último son las fuerzas, que no son de ninguna partícula.
    if (cual === 'bloques') return;
    const ultimo = Math.max(
      ...trozosDe(memoria, cuantas - 1, cuantas - 1).map(({ direccion, bytes }) => direccion + bytes),
    );
    expect(total - ultimo).toBeLessThan(BYTES_POR_LINEA);
  },
);

test.prop([principio, repartidas])(
  'con structs, saber dónde está cada una cuesta una línea',
  (desde, ids) => {
    const memoria: Memoria = { disposicion: 'estructuras', cuantas: ids.length, principio: desde };
    const todas = ids.map((id, sitio) => ({ id, sitio }));
    expect(lecturaDe(memoria, todas).lineas).toHaveLength(ids.length);
  },
);
