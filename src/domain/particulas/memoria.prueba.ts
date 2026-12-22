import { describe, expect, it } from 'vitest';
import {
  bytesDeLasParticulas,
  camposDe,
  empiezaDondeSea,
  lecturaDe,
  lineasDe,
  PRINCIPIOS,
  seLee,
  trozosDe,
  type Campo,
  type Disposicion,
  type Memoria,
  type Principio,
} from './memoria.ts';

const cien = (disposicion: Disposicion, principio: Principio = 0): Memoria => ({
  disposicion,
  cuantas: 100,
  principio,
});
const direcciones = (memoria: Memoria, sitio: number, id: number) =>
  Object.fromEntries(trozosDe(memoria, sitio, id).map(({ campo, direccion }) => [campo, direccion]));

describe('dónde está cada campo', () => {
  it('en P1, los 64 bytes de una partícula van seguidos', () => {
    expect(trozosDe(cien('estructuras'), 3, 40)).toEqual([
      { campo: 'id', direccion: 192, bytes: 4 },
      { campo: 'x', direccion: 196, bytes: 4 },
      { campo: 'y', direccion: 200, bytes: 4 },
      { campo: 'vx', direccion: 204, bytes: 4 },
      { campo: 'vy', direccion: 208, bytes: 4 },
      { campo: 'dibujo', direccion: 212, bytes: 44 },
    ]);
  });

  it('en P1′ el puntero está en el sitio y la partícula, donde la puso malloc', () => {
    // Los 100 punteros son 800 bytes. Con los 8 en los que malloc apunta el tamaño, y en múltiplos de 16, 816.
    const suya = 816 + 40 * 80;
    expect(trozosDe(cien('punteros'), 3, 40)).toEqual([
      { campo: 'puntero', direccion: 24, bytes: 8 },
      { campo: 'id', direccion: suya, bytes: 4 },
      { campo: 'x', direccion: suya + 4, bytes: 4 },
      { campo: 'y', direccion: suya + 8, bytes: 4 },
      { campo: 'vx', direccion: suya + 12, bytes: 4 },
      { campo: 'vy', direccion: suya + 16, bytes: 4 },
      { campo: 'dibujo', direccion: suya + 20, bytes: 44 },
    ]);
  });

  it('malloc no da nunca menos de 32 bytes, ni para un solo puntero', () => {
    const una: Memoria = { disposicion: 'punteros', cuantas: 1, principio: 0 };
    expect(direcciones(una, 0, 0)['id']).toBe(32);
    expect(direcciones({ ...una, cuantas: 4 }, 0, 0)['id']).toBe(48);
  });

  it('en P2 lo del dibujo no se mueve al ordenar: va por identificador', () => {
    expect(direcciones(cien('separadas'), 3, 40)).toEqual({
      id: 60,
      x: 64,
      y: 68,
      vx: 72,
      vy: 76,
      dibujo: 2048 + 40 * 44,
    });
  });

  it('en P3 cada campo tiene su array, que empieza en una línea nueva', () => {
    expect(direcciones(cien('columnas'), 3, 40)).toEqual({ id: 12, x: 460, y: 908, vx: 1356, vy: 1804 });
  });

  it('en P7 un bloque lleva dieciséis de cada campo, con el identificador al final', () => {
    expect(direcciones(cien('bloques'), 18, 40)).toEqual({ x: 456, y: 520, vx: 584, vy: 648, id: 712 });
  });

  it('un array que no empieza en una línea lleva todo lo suyo corrido, también el segundo de P2', () => {
    expect(direcciones(cien('estructuras', 48), 3, 40)).toMatchObject({ id: 240, x: 244, dibujo: 260 });
    expect(direcciones(cien('separadas', 48), 3, 40)).toMatchObject({ id: 108, dibujo: 2048 + 48 + 40 * 44 });
    expect(direcciones(cien('punteros', 48), 3, 40)).toMatchObject({ puntero: 72, id: 48 + 816 + 40 * 80 });
  });

  it('las que piden líneas enteras no miran dónde empieza', () => {
    for (const disposicion of ['columnas', 'bloques'] as const) {
      expect(empiezaDondeSea(disposicion)).toBe(false);
      expect(trozosDe(cien(disposicion, 48), 7, 7)).toEqual(trozosDe(cien(disposicion), 7, 7));
    }
    for (const disposicion of ['estructuras', 'punteros', 'separadas'] as const) {
      expect(empiezaDondeSea(disposicion)).toBe(true);
    }
  });

  it('dice qué campos hay en cada disposición', () => {
    expect(camposDe('punteros')).toEqual(['puntero', 'id', 'x', 'y', 'vx', 'vy', 'dibujo']);
    expect(camposDe('columnas')).toEqual(['id', 'x', 'y', 'vx', 'vy']);
  });
});

describe('cuánto ocupan', () => {
  it.each([
    ['estructuras', 0, 6400],
    ['estructuras', 16, 6464],
    // 816 hasta la primera, 99 saltos de 80 y los 64 de la última: 8800, que son 138 líneas.
    ['punteros', 0, 138 * 64],
    ['separadas', 0, 2048 + 4416],
    // 2048 y 4448, cada uno hasta el final de su línea.
    ['separadas', 48, 2048 + 4480],
    ['columnas', 0, 5 * 448],
    ['bloques', 0, 7 * 448],
  ] as const)('cien partículas, en %s desde el byte %d', (disposicion, principio, bytes) => {
    expect(bytesDeLasParticulas(cien(disposicion, principio))).toBe(bytes);
  });
});

describe('en qué líneas están', () => {
  it('en P1 una partícula ocupa una sola línea si el array empieza en una, y si no, dos', () => {
    const cuantas = PRINCIPIOS.map(
      (principio) => lineasDe(trozosDe(cien('estructuras', principio), 3, 3)).length,
    );
    expect(cuantas).toEqual([1, 2, 2, 2]);
  });

  it('cada línea sale una vez y por orden', () => {
    const trozo = (direccion: number, bytes: number) => ({ campo: 'x' as const, direccion, bytes });
    expect(lineasDe([trozo(200, 4), trozo(60, 8), trozo(0, 4), trozo(4, 4)])).toEqual([0, 1, 3]);
    expect(lineasDe([trozo(60, 4)])).toEqual([0]);
    expect(lineasDe([])).toEqual([]);
  });
});

describe('qué hay que traer para saber quién empuja', () => {
  it('solo la posición y, si lo hay, el puntero que lleva a ella', () => {
    const campos: readonly Campo[] = ['puntero', 'id', 'x', 'y', 'vx', 'vy', 'dibujo'];
    expect(campos.filter(seLee)).toEqual(['puntero', 'x', 'y']);
  });

  const cuatro = [40, 41, 42, 43].map((sitio) => ({ sitio, id: 99 - sitio }));

  it('en P1 cada partícula es una línea, empiece donde empiece el array', () => {
    for (const principio of PRINCIPIOS) {
      const lectura = lecturaDe(cien('estructuras', principio), cuatro);
      expect(lectura).toEqual({ lineas: [40, 41, 42, 43], bytesUsados: 32 });
    }
  });

  it('en P3 las cuatro x son una línea y las cuatro y, otra', () => {
    expect(lecturaDe(cien('columnas'), cuatro)).toEqual({ lineas: [9, 16], bytesUsados: 32 });
  });

  it('con punteros hay que leer también los punteros', () => {
    const { lineas, bytesUsados } = lecturaDe(cien('punteros'), cuatro);
    expect(bytesUsados).toBe(64);
    expect(lineas[0]).toBe(5);
  });

  it('las líneas salen por orden de dirección aunque las partículas no lo estén', () => {
    expect(lecturaDe(cien('estructuras'), cuatro.toReversed()).lineas).toEqual([40, 41, 42, 43]);
    expect(
      lecturaDe(cien('estructuras'), [
        { sitio: 9, id: 0 },
        { sitio: 10, id: 1 },
      ]).lineas,
    ).toEqual([9, 10]);
  });

  it('sin partículas no hay nada que leer', () => {
    expect(lecturaDe(cien('columnas'), [])).toEqual({ lineas: [], bytesUsados: 0 });
  });
});
