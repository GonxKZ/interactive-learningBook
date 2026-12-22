import { fc, it } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { KIB_POR_PAGINA, buscarHueco, juntar, ordenPara, paginasDe, pareja, partir } from './buddy.ts';
import type { Bloque } from './buddy.ts';

const ORDEN_MAXIMO = 4;

/** Un bloque cualquiera de un terreno de 16 páginas, colocado donde puede estar. */
const bloqueColocado = fc
  .integer({ min: 0, max: ORDEN_MAXIMO - 1 })
  .chain((orden) =>
    fc
      .integer({ min: 0, max: 2 ** (ORDEN_MAXIMO - orden) - 1 })
      .map((lugar): Bloque => ({ inicio: lugar * paginasDe(orden), orden, dueno: null })),
  );

describe('la pareja de un bloque', () => {
  it.prop([bloqueColocado])('es otra, mide lo mismo y la suya es él', ({ inicio, orden }) => {
    const otra = pareja(inicio, orden);
    expect(otra).not.toBe(inicio);
    expect(Math.abs(otra - inicio)).toBe(paginasDe(orden));
    expect(pareja(otra, orden)).toBe(inicio);
  });

  it.prop([bloqueColocado])('cabe con él en un bloque del doble', ({ inicio, orden }) => {
    expect(Math.min(inicio, pareja(inicio, orden)) % paginasDe(orden + 1)).toBe(0);
  });
});

describe('el orden que sirve para un tamaño', () => {
  it.prop([fc.integer({ min: 1, max: 1024 })])('es el más pequeño en el que cabe', (kib) => {
    const orden = ordenPara(kib);
    expect(paginasDe(orden) * KIB_POR_PAGINA).toBeGreaterThanOrEqual(kib);
    if (orden > 0) expect(paginasDe(orden - 1) * KIB_POR_PAGINA).toBeLessThan(kib);
  });
});

describe('partir y juntar', () => {
  it.prop([bloqueColocado.filter(({ orden }) => orden > 0)])('se deshacen el uno al otro', (bloque) => {
    const mitades = partir([bloque], bloque.inicio);
    expect(mitades.map(({ inicio, orden }) => [inicio, orden])).toEqual([
      [bloque.inicio, bloque.orden - 1],
      [bloque.inicio + paginasDe(bloque.orden - 1), bloque.orden - 1],
    ]);
    expect(juntar(mitades, bloque.inicio)).toEqual([bloque]);
    expect(juntar(mitades, bloque.inicio + paginasDe(bloque.orden - 1))).toEqual([bloque]);
  });
});

describe('buscar un hueco', () => {
  const ocupado = { letra: 'a', kib: 4 };
  it('elige el más pequeño que sirva, aunque haya uno mayor antes', () => {
    const bloques: readonly Bloque[] = [
      { inicio: 0, orden: 3, dueno: null },
      { inicio: 8, orden: 1, dueno: null },
      { inicio: 10, orden: 1, dueno: null },
      { inicio: 12, orden: 0, dueno: ocupado },
      { inicio: 13, orden: 0, dueno: null },
      { inicio: 14, orden: 1, dueno: ocupado },
    ];
    expect(buscarHueco(bloques, 1)).toEqual({ inicio: 8, orden: 1, dueno: null });
    expect(buscarHueco(bloques, 0)).toEqual({ inicio: 13, orden: 0, dueno: null });
    expect(buscarHueco(bloques, 2)).toEqual({ inicio: 0, orden: 3, dueno: null });
  });

  it('no encuentra nada si lo libre está repartido', () => {
    const bloques: readonly Bloque[] = [
      { inicio: 0, orden: 0, dueno: ocupado },
      { inicio: 1, orden: 0, dueno: null },
      { inicio: 2, orden: 0, dueno: null },
      { inicio: 3, orden: 0, dueno: ocupado },
    ];
    expect(buscarHueco(bloques, 1)).toBeNull();
  });
});
