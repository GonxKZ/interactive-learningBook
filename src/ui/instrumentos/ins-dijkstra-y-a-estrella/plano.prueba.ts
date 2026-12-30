import { describe, expect, it } from 'vitest';
import { caminoHasta, cerrar, empezar } from '#dominio/instrumentos/ins-dijkstra-y-a-estrella/busqueda.ts';
import type { Busqueda } from '#dominio/instrumentos/ins-dijkstra-y-a-estrella/busqueda.ts';
import {
  COLUMNAS,
  enSuSitio,
  FILAS,
  LLEGADA,
  MUROS,
  SALIDA,
} from '#dominio/instrumentos/ins-dijkstra-y-a-estrella/ciudad.ts';
import { anchoDeCalle, arbolDe, CALLES, muroDe, sueloDe, trazaDe } from './plano.ts';

const cuantos = (traza: string, letra: string): number => traza.split(letra).length - 1;

function acabada(porCalle: number): Busqueda {
  let busqueda = empezar(porCalle, []);
  for (let cierre = cerrar(busqueda); cierre !== null; cierre = cerrar(busqueda)) ({ busqueda } = cierre);
  return busqueda;
}

describe('las calles', () => {
  it('están todas, una vez cada una, y las rápidas son las anchas', () => {
    const todas = CALLES.map(({ traza }) => traza).join('');
    expect(cuantos(todas, 'H')).toBe(FILAS * (COLUMNAS - 1));
    expect(cuantos(todas, 'V')).toBe(COLUMNAS * (FILAS - 1));
    const anchos = CALLES.map(({ ancho }) => ancho);
    expect(anchos).toEqual(anchos.toSorted((una, otra) => otra - una));
    expect([anchoDeCalle(10), anchoDeCalle(15), anchoDeCalle(20)]).toEqual([0.38, 0.225, 0.07]);
  });
});

describe('lo cerrado', () => {
  it('de cada esquina, su cuadrado', () => {
    expect(sueloDe([0, enSuSitio(2, 3)])).toBe('M0 0h1v1h-1zM3 2h1v1h-1z');
  });

  it('el árbol lleva a cada cerrada desde otra que se cerró antes', () => {
    const busqueda = acabada(0);
    const arbol = arbolDe(busqueda);
    expect(cuantos(arbol, 'M')).toBe(busqueda.cerradas.length - 1);
    for (const [i, esquina] of busqueda.cerradas.entries()) {
      const previa = busqueda.desde[esquina] ?? null;
      expect(previa === null ? esquina : busqueda.cerradas.indexOf(previa)).toBe(
        previa === null ? SALIDA : Math.min(busqueda.cerradas.indexOf(previa), i - 1),
      );
    }
  });

  it('el camino va de A a B sin saltarse ninguna', () => {
    const camino = caminoHasta(LLEGADA, acabada(10));
    expect(trazaDe(camino)).toMatch(/^M3\.5 7\.5L.*L4\.5 1\.5$/u);
    expect(cuantos(trazaDe(camino), 'L')).toBe(camino.length - 1);
  });
});

describe('un muro', () => {
  it('une las esquinas cortadas que se tocan', () => {
    expect(muroDe([])).toBe('');
    expect(muroDe([0, 2])).toBe('M0.5 0.5h0M2.5 0.5h0');
    expect(cuantos(muroDe(MUROS.recto), 'H')).toBe(5);
    expect(cuantos(muroDe(MUROS.enU), 'V')).toBe(4);
  });
});
