import { describe, expect, it } from 'vitest';
import {
  VUELTA,
  anchoDelTramo,
  circuloDe,
  posicionDe,
  puntosPara,
  servidoresPorResto,
  sucesor,
} from './reparto.ts';
import type { Circulo, IdServidor } from './reparto.ts';

/** Un círculo de juguete con posiciones redondas. */
const circulo = (...puntos: readonly (readonly [number, IdServidor])[]): Circulo =>
  puntos.map(([posicion, servidor], numero) => ({ posicion, servidor, numero }));

const tres = circulo([10, 'lugo'], [20, 'soria'], [30, 'cadiz']);

describe('posicionDe', () => {
  it('son los cuatro primeros bytes del MD5, el menos significativo delante', () => {
    expect(posicionDe('')).toBe(0xd98c1dd4);
    expect(posicionDe('abc')).toBe(0x98500190);
  });
});

describe('circuloDe', () => {
  it('pone los puntos de cada servidor en orden de posición', () => {
    const puntos = circuloDe([
      { id: 'lugo', colocados: 3 },
      { id: 'cadiz', colocados: 2 },
    ]);
    expect(puntos).toHaveLength(5);
    expect(puntos.map(({ posicion }) => posicion)).toEqual(
      puntos.map(({ posicion }) => posicion).toSorted((a, b) => a - b),
    );
    expect(puntos.find(({ servidor, numero }) => servidor === 'lugo' && numero === 2)?.posicion).toBe(
      posicionDe('lugo-2'),
    );
  });

  it('distingue cuántos puntos tiene cada uno', () => {
    expect(circuloDe([{ id: 'lugo', colocados: 1 }])).toHaveLength(1);
    expect(circuloDe([{ id: 'lugo', colocados: 2 }])).toHaveLength(2);
  });
});

describe('sucesor', () => {
  it('da el punto que está justo ahí o el siguiente', () => {
    expect(sucesor(tres, 10)).toBe(0);
    expect(sucesor(tres, 11)).toBe(1);
    expect(sucesor(tres, 20)).toBe(1);
    expect(sucesor(tres, 30)).toBe(2);
  });

  it('da la vuelta después del último', () => {
    expect(sucesor(tres, 31)).toBe(0);
    expect(sucesor(tres, 0)).toBe(0);
  });

  it('no encuentra nada en un círculo vacío', () => {
    expect(sucesor([], 5)).toBe(-1);
  });
});

describe('anchoDelTramo', () => {
  it('mide desde el punto anterior, dando la vuelta en el primero', () => {
    expect(anchoDelTramo(tres, 1)).toBe(10);
    expect(anchoDelTramo(tres, 0)).toBe(10 - 30 + VUELTA);
  });

  it('entre todos los tramos se reparten el círculo entero', () => {
    expect(tres.reduce((suma, _, indice) => suma + anchoDelTramo(tres, indice), 0)).toBe(VUELTA);
  });

  it('un punto solo se queda con todo, y uno que no existe con nada', () => {
    expect(anchoDelTramo(circulo([7, 'lugo']), 0)).toBe(VUELTA);
    expect(anchoDelTramo(tres, 3)).toBe(0);
    expect(anchoDelTramo([], 0)).toBe(0);
  });
});

describe('puntosPara', () => {
  const repetido = circulo([10, 'lugo'], [20, 'lugo'], [30, 'cadiz'], [40, 'soria']);
  const quienes = (copias: number, saltar: boolean, posicion = 5) =>
    puntosPara(repetido, posicion, copias, saltar).map(({ servidor }) => servidor);

  it('se salta los puntos de un servidor que ya tiene copia', () => {
    expect(quienes(3, true)).toEqual(['lugo', 'cadiz', 'soria']);
  });

  it('sin saltárselos, dos copias caen en la misma máquina', () => {
    expect(quienes(3, false)).toEqual(['lugo', 'lugo', 'cadiz']);
  });

  it('da la vuelta al círculo', () => {
    expect(quienes(2, true, 35)).toEqual(['soria', 'lugo']);
  });

  it('se queda corto si no hay tantos servidores, o tantos puntos', () => {
    expect(quienes(9, true)).toEqual(['lugo', 'cadiz', 'soria']);
    expect(quienes(9, false)).toHaveLength(4);
    expect(puntosPara([], 5, 2, true)).toEqual([]);
  });
});

describe('servidoresPorResto', () => {
  const lista: readonly IdServidor[] = ['cadiz', 'lugo', 'soria'];

  it('usa el resto de dividir entre cuántos hay', () => {
    expect(servidoresPorResto(lista, 7, 1)).toEqual(['lugo']);
    expect(servidoresPorResto(lista, 6, 1)).toEqual(['cadiz']);
  });

  it('pone las demás copias en los siguientes, sin repetir servidor', () => {
    expect(servidoresPorResto(lista, 8, 2)).toEqual(['soria', 'cadiz']);
    expect(servidoresPorResto(lista, 8, 5)).toEqual(['soria', 'cadiz', 'lugo']);
  });

  it('no reparte nada si no hay servidores', () => {
    expect(servidoresPorResto([], 8, 2)).toEqual([]);
  });
});
