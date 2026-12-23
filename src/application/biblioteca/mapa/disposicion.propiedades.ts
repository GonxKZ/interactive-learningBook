import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { centroDe, disponer, obraEn, trazarHojas, vecina } from './disposicion.ts';

const obras = fc.array(
  fc.record({ anio: fc.integer({ min: 1936, max: 1960 }), capa: fc.integer({ min: 0, max: 16 }) }),
  { maxLength: 120 },
);
const mapaDe = (lista: readonly { readonly anio: number; readonly capa: number }[]) =>
  disponer(
    lista.map(({ anio }) => anio),
    lista.map(({ capa }) => capa),
    { desde: 1936, hasta: 1960 },
  );

describe('leyes del mapa', () => {
  test.prop([obras])(
    'cada obra tiene su hoja, en su año, y desde el centro de la hoja se vuelve a la obra',
    (lista) => {
      const mapa = mapaDe(lista);
      expect(mapa.filas.flat()).toHaveLength(lista.length);
      lista.forEach(({ anio }, p) => {
        expect(mapa.hojas[p]?.y).toBe(1960 - anio);
        const centro = centroDe(mapa, p);
        expect(centro === null ? null : obraEn(mapa, centro)).toBe(p);
      });
    },
  );

  test.prop([obras])('dos hojas no se pisan y ninguna se sale del ancho', (lista) => {
    const mapa = mapaDe(lista);
    const sitios = mapa.hojas.map(({ x, y }) => `${x} ${y}`);
    expect(new Set(sitios).size).toBe(sitios.length);
    for (const { x } of mapa.hojas) {
      expect(x).toBeGreaterThanOrEqual(-mapa.ancho / 2);
      expect(x + 1).toBeLessThanOrEqual(mapa.ancho / 2);
    }
  });

  test.prop([obras])('en cada fila, al alejarse del centro nunca se baja de capa', (lista) => {
    const mapa = mapaDe(lista);
    for (const fila of mapa.filas) {
      const porLejania = fila
        .map((p) => ({ lejos: Math.abs((mapa.hojas[p]?.x ?? 0) + 0.5), capa: lista[p]?.capa ?? 0 }))
        .sort((a, b) => a.lejos - b.lejos);
      for (let k = 2; k < porLejania.length; k += 1) {
        expect(porLejania[k]?.capa).toBeGreaterThanOrEqual(porLejania[k - 2]?.capa ?? 0);
      }
    }
  });

  test.prop([obras])('a los lados se recorre el año entero, y volver deshace el paso', (lista) => {
    const mapa = mapaDe(lista);
    for (const fila of mapa.filas) {
      const recorridas: number[] = [];
      for (let p = fila[0] ?? null; p !== null; p = vecina(mapa, p, 'derecha')) {
        const siguiente = vecina(mapa, p, 'derecha');
        if (siguiente !== null) expect(vecina(mapa, siguiente, 'izquierda')).toBe(p);
        recorridas.push(p);
      }
      expect(recorridas).toEqual(fila);
    }
  });

  test.prop([obras])('el trazo lleva una hoja por obra', (lista) => {
    const trazo = trazarHojas(mapaDe(lista), lista.keys());
    expect(trazo.split('z')).toHaveLength(lista.length + 1);
  });
});
