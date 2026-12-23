import { describe, expect, it } from 'vitest';
import {
  PAGINA,
  RAIZ,
  cubreUnaLinea,
  existe,
  lineaDe,
  lineaEnLaDeEncima,
  mismaTabla,
  primeraPaginaDe,
  tablaDe,
  tablasPara,
  tablasQueFaltan,
} from './arbol.ts';

/** `x`, en 0x555555558010. Las líneas son las que leyó un procesador en `pruebas/arbol-de-tablas`. */
const X = Math.floor(0x555555558010 / PAGINA);
const SEGUIDAS = (desde: number, cuantas: number, salto = 1): readonly number[] =>
  Array.from({ length: cuantas }, (_, i) => desde + i * salto);
const cuenta = (paginas: readonly number[]): readonly number[] => {
  const tablas = tablasPara(paginas);
  return [3, 2, 1, 0].map((piso) => tablas.filter((tabla) => tabla.piso === piso).length);
};

describe('la línea de cada tabla', () => {
  it('son 170, 341, 170 y 344 para la dirección de x', () => {
    expect([lineaDe(X, 3), lineaDe(X, 2), lineaDe(X, 1), lineaDe(X, 0)]).toEqual([170, 341, 170, 344]);
  });

  it('cambia solo en la última tabla al pasar a la página de al lado', () => {
    expect([lineaDe(X + 1, 3), lineaDe(X + 1, 2), lineaDe(X + 1, 1), lineaDe(X + 1, 0)]).toEqual([
      170, 341, 170, 345,
    ]);
  });

  it('vuelve a cero en la última y avanza en la de encima al pasar de 2 MiB', () => {
    expect([lineaDe(511, 0), lineaDe(511, 1)]).toEqual([511, 0]);
    expect([lineaDe(512, 0), lineaDe(512, 1)]).toEqual([0, 1]);
  });

  it('cubre 1, 512, 512² y 512³ páginas', () => {
    expect([cubreUnaLinea(0), cubreUnaLinea(1), cubreUnaLinea(2), cubreUnaLinea(3)]).toEqual([
      1, 512, 262144, 134217728,
    ]);
  });
});

describe('una tabla', () => {
  it('empieza en un múltiplo de lo que cubre', () => {
    expect(primeraPaginaDe(tablaDe(X, 0))).toBe(X - 344);
    expect(primeraPaginaDe(tablaDe(X, RAIZ))).toBe(0);
  });

  it('sabe qué línea ocupa en la de encima', () => {
    expect(lineaEnLaDeEncima(tablaDe(X, 0))).toBe(170);
    expect(lineaEnLaDeEncima(tablaDe(X, 1))).toBe(341);
    expect(lineaEnLaDeEncima(tablaDe(X, 2))).toBe(170);
  });

  it('es la misma si están en el mismo piso y cubren lo mismo', () => {
    expect(mismaTabla(tablaDe(0, 0), tablaDe(511, 0))).toBe(true);
    expect(mismaTabla(tablaDe(0, 0), tablaDe(512, 0))).toBe(false);
    expect(mismaTabla(tablaDe(0, 0), tablaDe(0, 1))).toBe(false);
  });
});

describe('las tablas que hacen falta', () => {
  it('sin páginas, solo la primera', () => {
    expect(tablasPara([])).toEqual([{ piso: 3, cual: 0 }]);
  });

  it('con una página, una en cada piso', () => {
    expect(cuenta([X])).toEqual([1, 1, 1, 1]);
  });

  it('con 512 páginas seguidas desde un múltiplo de 512, las mismas cuatro', () => {
    expect(cuenta(SEGUIDAS(1024, 512))).toEqual([1, 1, 1, 1]);
    expect(cuenta(SEGUIDAS(1024, 513))).toEqual([1, 1, 1, 2]);
    expect(cuenta(SEGUIDAS(1023, 2))).toEqual([1, 1, 1, 2]);
  });

  it('con 16 384 páginas, las que contó Linux en el programa del capítulo', () => {
    expect(cuenta(SEGUIDAS(0, 16384))).toEqual([1, 1, 1, 32]);
    expect(cuenta(SEGUIDAS(0, 16384, 512))).toEqual([1, 1, 32, 16384]);
  });

  it('con diez páginas, 31 como mucho', () => {
    expect(tablasPara(SEGUIDAS(0, 10, 512 ** 3))).toHaveLength(31);
  });

  it('van de la primera a la última y, en cada piso, por direcciones', () => {
    expect(tablasPara([512 * 7, 3]).map(({ piso, cual }) => [piso, cual])).toEqual([
      [3, 0],
      [2, 0],
      [1, 0],
      [0, 0],
      [0, 7],
    ]);
  });
});

describe('las que faltan para llegar a una página', () => {
  it('son tres, de arriba abajo, si solo está la primera', () => {
    expect(tablasQueFaltan(tablasPara([]), X).map(({ piso }) => piso)).toEqual([2, 1, 0]);
  });

  it('no es ninguna si la página de al lado ya está', () => {
    expect(tablasQueFaltan(tablasPara([X]), X + 1)).toEqual([]);
  });

  it('es una, la última, a 2 MiB', () => {
    expect(tablasQueFaltan(tablasPara([X]), X + 512)).toEqual([tablaDe(X + 512, 0)]);
  });

  it('existe si está en la lista', () => {
    expect(existe(tablasPara([X]), tablaDe(X, 0))).toBe(true);
    expect(existe(tablasPara([X]), tablaDe(X + 512, 0))).toBe(false);
  });
});
