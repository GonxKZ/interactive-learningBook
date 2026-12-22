import { describe, expect, it } from 'vitest';
import {
  bytesDeLaMemoria,
  camposDe,
  lecturaDe,
  seLee,
  trozosDe,
  type Campo,
  type Disposicion,
} from './memoria.ts';

const direcciones = (disposicion: Disposicion, cuantas: number, sitio: number, id: number) =>
  Object.fromEntries(
    trozosDe(disposicion, cuantas, sitio, id).map(({ campo, direccion }) => [campo, direccion]),
  );

describe('dónde está cada campo', () => {
  it('en P1, los 64 bytes de una partícula van seguidos', () => {
    expect(trozosDe('estructuras', 100, 3, 40)).toEqual([
      { campo: 'id', direccion: 192, bytes: 4 },
      { campo: 'x', direccion: 196, bytes: 4 },
      { campo: 'y', direccion: 200, bytes: 4 },
      { campo: 'vx', direccion: 204, bytes: 4 },
      { campo: 'vy', direccion: 208, bytes: 4 },
      { campo: 'dibujo', direccion: 212, bytes: 44 },
    ]);
  });

  it('en P1′ el puntero está en el sitio y la partícula, donde la puso malloc', () => {
    // 100 punteros de 8 bytes son 800, que hasta la línea siguiente llegan a 832.
    expect(trozosDe('punteros', 100, 3, 40)).toEqual([
      { campo: 'puntero', direccion: 24, bytes: 8 },
      { campo: 'id', direccion: 832 + 40 * 80 + 16, bytes: 4 },
      { campo: 'x', direccion: 832 + 40 * 80 + 20, bytes: 4 },
      { campo: 'y', direccion: 832 + 40 * 80 + 24, bytes: 4 },
      { campo: 'vx', direccion: 832 + 40 * 80 + 28, bytes: 4 },
      { campo: 'vy', direccion: 832 + 40 * 80 + 32, bytes: 4 },
      { campo: 'dibujo', direccion: 832 + 40 * 80 + 36, bytes: 44 },
    ]);
  });

  it('en P2 lo del dibujo no se mueve al ordenar: va por identificador', () => {
    expect(direcciones('separadas', 100, 3, 40)).toEqual({
      id: 60,
      x: 64,
      y: 68,
      vx: 72,
      vy: 76,
      dibujo: 2048 + 40 * 44,
    });
  });

  it('en P3 cada campo tiene su array, que empieza en una línea nueva', () => {
    expect(direcciones('columnas', 100, 3, 40)).toEqual({ id: 12, x: 460, y: 908, vx: 1356, vy: 1804 });
  });

  it('en P7 un bloque lleva dieciséis de cada campo, con el identificador al final', () => {
    expect(direcciones('bloques', 100, 18, 40)).toEqual({ x: 456, y: 520, vx: 584, vy: 648, id: 712 });
  });

  it('dice qué campos hay en cada disposición', () => {
    expect(camposDe('punteros')).toEqual(['puntero', 'id', 'x', 'y', 'vx', 'vy', 'dibujo']);
    expect(camposDe('columnas')).toEqual(['id', 'x', 'y', 'vx', 'vy']);
  });
});

describe('cuánto ocupan', () => {
  it.each([
    ['estructuras', 6400],
    ['punteros', 832 + 8000],
    ['separadas', 2048 + 4416],
    ['columnas', 5 * 448],
    ['bloques', 7 * 448],
  ] as const)('cien partículas, en %s', (disposicion, bytes) => {
    expect(bytesDeLaMemoria(disposicion, 100)).toBe(bytes);
  });
});

describe('qué hay que traer para saber quién empuja', () => {
  it('solo la posición y, si lo hay, el puntero que lleva a ella', () => {
    const campos: readonly Campo[] = ['puntero', 'id', 'x', 'y', 'vx', 'vy', 'dibujo'];
    expect(campos.filter(seLee)).toEqual(['puntero', 'x', 'y']);
  });

  const cuatro = [40, 41, 42, 43].map((sitio) => ({ sitio, id: 99 - sitio }));

  it('en P1 cada partícula es una línea', () => {
    expect(lecturaDe('estructuras', 100, cuatro)).toEqual({ lineas: [40, 41, 42, 43], bytesUsados: 32 });
  });

  it('en P3 las cuatro x son una línea y las cuatro y, otra', () => {
    expect(lecturaDe('columnas', 100, cuatro)).toEqual({ lineas: [9, 16], bytesUsados: 32 });
  });

  it('con punteros hay que leer también los punteros', () => {
    const { lineas, bytesUsados } = lecturaDe('punteros', 100, cuatro);
    expect(bytesUsados).toBe(64);
    expect(lineas[0]).toBe(5);
  });

  it('las líneas salen por orden de dirección aunque las partículas no lo estén', () => {
    expect(lecturaDe('estructuras', 100, cuatro.toReversed()).lineas).toEqual([40, 41, 42, 43]);
    expect(
      lecturaDe('estructuras', 100, [
        { sitio: 9, id: 0 },
        { sitio: 10, id: 1 },
      ]).lineas,
    ).toEqual([9, 10]);
  });

  it('sin partículas no hay nada que leer', () => {
    expect(lecturaDe('columnas', 100, [])).toEqual({ lineas: [], bytesUsados: 0 });
  });
});
