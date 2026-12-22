import { describe, expect, it } from 'vitest';
import {
  DIRECCION_DE_LOS_DATOS,
  crearMemoria,
  escribir,
  falloDeAcceso,
  leer,
  palabraDe,
  palabraEn,
  primerasPalabras,
  recordarPalabra,
} from './memoria.ts';

const D = DIRECCION_DE_LOS_DATOS;

describe('la memoria de datos', () => {
  it('empieza en su dirección con las palabras que se le dan y ceros detrás', () => {
    const memoria = crearMemoria(1024, [7, -1]);
    expect(D).toBe(0x2000);
    expect(palabraEn(memoria, D)).toBe(7);
    expect(palabraEn(memoria, D + 4)).toBe(-1);
    expect(palabraEn(memoria, D + 8)).toBe(0);
    expect(memoria.bytes).toBe(1024);
  });

  it('guarda los bytes de una palabra de menor a mayor peso', () => {
    const memoria = escribir(crearMemoria(256), D, 4, 0x11223344);
    expect(leer(memoria, D, 1, false)).toBe(0x44);
    expect(leer(memoria, D + 3, 1, false)).toBe(0x11);
    expect(leer(memoria, D + 2, 2, false)).toBe(0x1122);
    expect(leer(memoria, D, 2, false)).toBe(0x3344);
    expect(leer(memoria, D, 4, false)).toBe(0x11223344);
  });

  it('extiende el signo solo cuando se le pide', () => {
    const memoria = escribir(crearMemoria(256), D, 4, 0x8000ff80);
    expect(leer(memoria, D, 1, true)).toBe(-128);
    expect(leer(memoria, D, 1, false)).toBe(0x80);
    expect(leer(memoria, D + 2, 2, true)).toBe(-32768);
    expect(leer(memoria, D + 2, 2, false)).toBe(0x8000);
    expect(leer(memoria, D, 4, false)).toBe(0x8000ff80 | 0);
  });

  it('un byte o media palabra solo cambian sus bytes', () => {
    let memoria = crearMemoria(256, [0x11223344]);
    memoria = escribir(memoria, D + 1, 1, 0xabcd);
    expect(palabraEn(memoria, D)).toBe(0x1122cd44);
    memoria = escribir(memoria, D + 2, 2, 0x12345678);
    expect(palabraEn(memoria, D)).toBe(0x5678cd44);
  });

  it('una escritura no toca la memoria de antes y comparte las páginas que no cambian', () => {
    const antes = crearMemoria(1024);
    const despues = escribir(antes, D + 4, 4, 9);
    expect(palabraEn(antes, D + 4)).toBe(0);
    expect(palabraEn(despues, D + 4)).toBe(9);
    expect(despues.paginas[1]).toBe(antes.paginas[1]);
    expect(despues.paginas[0]).not.toBe(antes.paginas[0]);
  });

  it('detecta los accesos desalineados y los que se salen', () => {
    const memoria = crearMemoria(256);
    expect(falloDeAcceso(memoria, D, 4)).toBeNull();
    expect(falloDeAcceso(memoria, D + 252, 4)).toBeNull();
    expect(falloDeAcceso(memoria, D + 255, 1)).toBeNull();
    expect(falloDeAcceso(memoria, D + 2, 4)).toBe('desalineado');
    expect(falloDeAcceso(memoria, D + 1, 2)).toBe('desalineado');
    expect(falloDeAcceso(memoria, D + 256, 4)).toBe('fuera');
    expect(falloDeAcceso(memoria, D + 256, 1)).toBe('fuera');
    expect(falloDeAcceso(memoria, D - 4, 4)).toBe('fuera');
    expect(falloDeAcceso(memoria, D - 1, 1)).toBe('fuera');
    expect(falloDeAcceso(memoria, 0, 1)).toBe('fuera');
  });

  it('redondea el tamaño a palabras enteras y no admite tamaños absurdos', () => {
    expect(crearMemoria(6).bytes).toBe(8);
    expect(crearMemoria(-5).bytes).toBe(0);
    expect(crearMemoria(2 ** 40).bytes).toBe(2 ** 20);
    expect(falloDeAcceso(crearMemoria(0), D, 1)).toBe('fuera');
  });

  it('descarta las palabras que no caben y redondea las que no son enteras', () => {
    const memoria = crearMemoria(8, [1.7, 2 ** 32 + 5, 3]);
    expect(palabraEn(memoria, D)).toBe(1);
    expect(palabraEn(memoria, D + 4)).toBe(5);
    expect(memoria.paginas.flat()).toHaveLength(2);
  });
});

describe('las palabras que se enseñan', () => {
  it('al empezar, las que tienen datos, y ocho como mucho', () => {
    const memoria = crearMemoria(1024);
    expect(primerasPalabras(memoria)).toEqual([]);
    expect(primerasPalabras(memoria, [7, 0, 9])).toEqual([D, D + 4, D + 8]);
    const muchas = primerasPalabras(
      memoria,
      Array.from({ length: 20 }, () => 1),
    );
    expect(muchas).toHaveLength(8);
    expect(primerasPalabras(crearMemoria(8), [1, 2, 3])).toEqual([D, D + 4]);
  });

  it('un byte pertenece a la palabra que empieza en el múltiplo de cuatro anterior', () => {
    expect([D, D + 3, D + 4, D + 7].map(palabraDe)).toEqual([D, D, D + 4, D + 4]);
    expect(palabraDe(0xffffffff)).toBe(0xfffffffc);
  });

  it('se añade la que se acaba de tocar, en su sitio y una sola vez', () => {
    const antes = [D, D + 16];
    expect(recordarPalabra(antes, D + 9)).toEqual([D, D + 8, D + 16]);
    expect(recordarPalabra(antes, D + 18)).toBe(antes);
  });

  it('con dieciséis ya no cabe otra', () => {
    const quince = Array.from({ length: 15 }, (_, orden) => D + 4 * orden);
    const dieciseis = recordarPalabra(quince, D + 400);
    expect(dieciseis).toHaveLength(16);
    expect(recordarPalabra(dieciseis, D + 800)).toBe(dieciseis);
  });
});
