import { describe, expect, it } from 'vitest';
import { crearAzar } from '#dominio/azar/azar.ts';
import { alReves, palabrasAlAzar, palabrasDe, rechazo } from './patrones.ts';

const carriles = Array.from({ length: 32 }, (_, k) => k);

describe('patrones de acceso de un warp', () => {
  it('con paso, el carril k pide la palabra inicio + k · paso', () => {
    expect(palabrasDe({ tipo: 'paso', paso: 3, inicio: 1 })).toEqual(carriles.map((k) => 1 + 3 * k));
    expect(palabrasDe({ tipo: 'paso', paso: 0, inicio: 7 })).toEqual(carriles.map(() => 7));
  });

  it('una columna de una matriz de 32 columnas cae entera en el mismo banco', () => {
    expect(palabrasDe({ tipo: 'columna', columna: 0, relleno: 0 })).toEqual(carriles.map((k) => 32 * k));
    expect(palabrasDe({ tipo: 'columna', columna: 5, relleno: 1 })).toEqual(carriles.map((k) => 33 * k + 5));
    expect(palabrasDe({ tipo: 'columna', columna: 2, relleno: 2 })).toEqual(carriles.map((k) => 34 * k + 2));
  });

  it('con las filas barajadas, ni las columnas ni las filas repiten banco', () => {
    expect(palabrasDe({ tipo: 'columna-barajada', columna: 0 })).toEqual(carriles.map((k) => 32 * k + k));
    expect(palabrasDe({ tipo: 'columna-barajada', columna: 5 }).slice(0, 4)).toEqual([5, 36, 71, 102]);
    for (const uno of carriles) {
      const columna = palabrasDe({ tipo: 'columna-barajada', columna: uno });
      const fila = carriles.map((c) => palabrasDe({ tipo: 'columna-barajada', columna: c })[uno] ?? 0);
      expect(new Set(columna.map((palabra) => palabra % 32)).size).toBe(32);
      expect(fila.toSorted((a, b) => a - b)).toEqual(carriles.map((k) => 32 * uno + k));
    }
  });

  it('da la vuelta a los bits del índice, como la FFT al reordenar', () => {
    expect(alReves(1, 5)).toBe(16);
    expect(alReves(6, 5)).toBe(12);
    expect(alReves(3, 10)).toBe(768);
    expect(palabrasDe({ tipo: 'bits-al-reves', bits: 5, relleno: 0 }).toSorted((a, b) => a - b)).toEqual(
      carriles,
    );
    expect(palabrasDe({ tipo: 'bits-al-reves', bits: 10, relleno: 0 })).toEqual(
      carriles.map((k) => alReves(k, 5) * 32),
    );
  });

  it('el relleno de los bits al revés añade una palabra cada 32', () => {
    expect(palabrasDe({ tipo: 'bits-al-reves', bits: 10, relleno: 1 })).toEqual(
      carriles.map((k) => alReves(k, 5) * 33),
    );
  });

  it('al azar, la misma semilla da las mismas palabras y otra semilla, otras', () => {
    const una = palabrasAlAzar(crearAzar(4), 128);
    expect(una.palabras).toEqual(palabrasAlAzar(crearAzar(4), 128).palabras);
    expect(una.palabras).not.toEqual(palabrasAlAzar(crearAzar(5), 128).palabras);
    expect(una.palabras.every((palabra) => palabra >= 0 && palabra < 128)).toBe(true);
    expect(una.palabras).toHaveLength(32);
    expect(palabrasAlAzar(una.azar, 128).palabras).not.toEqual(una.palabras);
  });

  it('rechaza los patrones que se salen de la memoria del modelo', () => {
    expect(rechazo({ tipo: 'paso', paso: 64, inicio: 63 })).toBeNull();
    expect(rechazo({ tipo: 'paso', paso: 65, inicio: 0 })).toMatch(/paso/u);
    expect(rechazo({ tipo: 'paso', paso: -1, inicio: 0 })).toMatch(/paso/u);
    expect(rechazo({ tipo: 'paso', paso: 1.5, inicio: 0 })).toMatch(/paso/u);
    expect(rechazo({ tipo: 'paso', paso: 1, inicio: 64 })).toMatch(/inicio/u);
    expect(rechazo({ tipo: 'paso', paso: 1, inicio: -1 })).toMatch(/inicio/u);
    expect(rechazo({ tipo: 'columna', columna: 31, relleno: 4 })).toBeNull();
    expect(rechazo({ tipo: 'columna', columna: 32, relleno: 0 })).toMatch(/columna/u);
    expect(rechazo({ tipo: 'columna', columna: -1, relleno: 0 })).toMatch(/columna/u);
    expect(rechazo({ tipo: 'columna', columna: 0, relleno: 5 })).toMatch(/relleno/u);
    expect(rechazo({ tipo: 'columna', columna: 0, relleno: -1 })).toMatch(/relleno/u);
    expect(rechazo({ tipo: 'columna-barajada', columna: 0 })).toBeNull();
    expect(rechazo({ tipo: 'columna-barajada', columna: 31 })).toBeNull();
    expect(rechazo({ tipo: 'columna-barajada', columna: 32 })).toMatch(/columna/u);
    expect(rechazo({ tipo: 'columna-barajada', columna: -1 })).toMatch(/columna/u);
    expect(rechazo({ tipo: 'bits-al-reves', bits: 5, relleno: 1 })).toBeNull();
    expect(rechazo({ tipo: 'bits-al-reves', bits: 10, relleno: 0 })).toBeNull();
    expect(rechazo({ tipo: 'bits-al-reves', bits: 4, relleno: 0 })).toMatch(/bits/u);
    expect(rechazo({ tipo: 'bits-al-reves', bits: 11, relleno: 0 })).toMatch(/bits/u);
    expect(rechazo({ tipo: 'bits-al-reves', bits: 6, relleno: 2 })).toMatch(/relleno/u);
    expect(rechazo({ tipo: 'bits-al-reves', bits: 6, relleno: -1 })).toMatch(/relleno/u);
  });

  it('ningún patrón válido pide una palabra fuera de los 8 KiB del modelo', () => {
    const extremos = [
      palabrasDe({ tipo: 'paso', paso: 64, inicio: 63 }),
      palabrasDe({ tipo: 'columna', columna: 31, relleno: 4 }),
      palabrasDe({ tipo: 'bits-al-reves', bits: 10, relleno: 1 }),
    ];
    for (const palabras of extremos) expect(Math.max(...palabras)).toBeLessThan(2048);
  });
});
