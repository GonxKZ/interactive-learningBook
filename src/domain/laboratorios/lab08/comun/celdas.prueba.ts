import { describe, expect, it } from 'vitest';
import { basura, escribirCasilla, leerCasilla } from './celdas.ts';

describe('las casillas de una zona de memoria', () => {
  it('una casilla escrita guarda su valor y las demás conservan el contenido inicial', () => {
    const escritas = escribirCasilla({}, 3, 42);
    expect(leerCasilla(escritas, 3, { tipo: 'ceros' })).toBe(42);
    expect(leerCasilla(escritas, 4, { tipo: 'ceros' })).toBe(0);
    expect(leerCasilla(escritas, 4, { tipo: 'valor', valor: 0xffff_ffff })).toBe(0xffff_ffff);
    const sucia = { tipo: 'basura', semilla: 7, maximo: 16, desplazamiento: 0, zancada: 1 } as const;
    expect(leerCasilla(escritas, 4, sucia)).toBe(basura(7, 4, 16));
    // La basura depende del byte que ocupa la casilla: la 4 de una zona que empieza en 0x80, de 4 en 4.
    expect(leerCasilla(escritas, 4, { ...sucia, desplazamiento: 0x80, zancada: 4 })).toBe(
      basura(7, 0x90, 16),
    );
  });

  it('escribir no cambia las casillas que ya había', () => {
    const antes = escribirCasilla({}, 1, 5);
    const despues = escribirCasilla(antes, 1, 6);
    expect(leerCasilla(antes, 1, { tipo: 'ceros' })).toBe(5);
    expect(leerCasilla(despues, 1, { tipo: 'ceros' })).toBe(6);
  });
});

describe('la basura de la memoria sin limpiar', () => {
  it('es siempre la misma para la misma semilla y la misma casilla', () => {
    expect(basura(11, 5, 16)).toBe(basura(11, 5, 16));
  });

  it('cae entre cero y el máximo, sin llegar a él', () => {
    for (let indice = 0; indice < 200; indice += 1) {
      const valor = basura(3, indice, 16);
      expect(valor).toBeGreaterThanOrEqual(0);
      expect(valor).toBeLessThan(16);
      expect(Number.isInteger(valor)).toBe(true);
    }
  });

  it('cambia de una casilla a otra y de una semilla a otra', () => {
    const primeras = (semilla: number) =>
      Array.from({ length: 16 }, (_, indice) => basura(semilla, indice, 1024));
    expect(new Set(primeras(1)).size).toBeGreaterThan(8);
    expect(primeras(1)).not.toEqual(primeras(2));
  });

  it('sale de la mezcla de 32 bits que usa también el programa en C++ del contraste', () => {
    // Calculados aparte, con la misma mezcla escrita en Python.
    expect([0, 1, 2, 3].map((indice) => basura(1, indice, 2 ** 30))).toEqual([
      418_728_309, 307_983_334, 184_542_096, 610_293_283,
    ]);
    expect(Array.from({ length: 8 }, (_, indice) => basura(1, indice, 16))).toEqual([5, 6, 0, 3, 8, 4, 0, 0]);
  });
});
