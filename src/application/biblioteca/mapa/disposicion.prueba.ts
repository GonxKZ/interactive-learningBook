import { describe, expect, it } from 'vitest';
import { centroDe, disponer, filaDelAnio, obraEn, trazarHojas, vecina } from './disposicion.ts';

/*
 * Obras 0 a 6. 1938 tiene cuatro (capas 2, 0, 1 y 0), 1937 ninguna, y 1936 y 1940, una y dos.
 */
const ANIOS = [1938, 1938, 1938, 1938, 1936, 1940, 1940];
const CAPAS = [2, 0, 1, 0, 0, 1, 0];
const mapa = disponer(ANIOS, CAPAS, { desde: 1936, hasta: 1940 });

describe('la disposición de las obras en el mapa', () => {
  it('una fila por año, el último arriba, y las capas hondas en el centro', () => {
    expect(mapa.filas).toEqual([[5, 6], [], [0, 3, 1, 2], [], [4]]);
    expect(mapa.ancho).toBe(4);
    expect(filaDelAnio(mapa, 1938)).toBe(2);
  });

  it('cada fila está centrada, tenga hojas pares o impares', () => {
    expect(mapa.hojas[0]).toEqual({ x: -2, y: 2 });
    expect(mapa.hojas[2]).toEqual({ x: 1, y: 2 });
    expect(mapa.hojas[4]).toEqual({ x: -0.5, y: 4 });
    expect(centroDe(mapa, 4)).toEqual({ x: 0, y: 4.5 });
    expect(centroDe(mapa, 9)).toBeNull();
  });

  it('una obra de fuera de los años del mapa es un error, no una hoja perdida', () => {
    expect(() => disponer([1941], [0], { desde: 1936, hasta: 1940 })).toThrow('La obra 0 es de 1941');
    expect(() => disponer([1935], [0], { desde: 1936, hasta: 1940 })).toThrow('va de 1936 a 1940');
  });

  it('sin obras, el mapa no tiene ancho', () => {
    expect(disponer([], [], { desde: 0, hasta: 0 })).toEqual({
      anios: { desde: 0, hasta: 0 },
      filas: [[]],
      ancho: 0,
      hojas: [],
    });
  });
});

describe('de un punto a su obra', () => {
  it('da la hoja que hay debajo', () => {
    expect(obraEn(mapa, { x: -2, y: 2 })).toBe(0);
    expect(obraEn(mapa, { x: -1.01, y: 2.9 })).toBe(0);
    expect(obraEn(mapa, { x: -1, y: 2.9 })).toBe(3);
    expect(obraEn(mapa, { x: 1.99, y: 2 })).toBe(2);
  });

  it('fuera de la fila no hay ninguna, salvo que se dé margen', () => {
    expect(obraEn(mapa, { x: 2, y: 2 })).toBeNull();
    expect(obraEn(mapa, { x: -2.1, y: 2 })).toBeNull();
    expect(obraEn(mapa, { x: 2.9, y: 2 }, 1)).toBe(2);
    expect(obraEn(mapa, { x: 3, y: 2 }, 1)).toBeNull();
    expect(obraEn(mapa, { x: -3, y: 2 }, 1)).toBe(0);
    expect(obraEn(mapa, { x: -3.1, y: 2 }, 1)).toBeNull();
  });

  it('un año sin obras, o fuera del mapa, no da ninguna', () => {
    expect(obraEn(mapa, { x: 0, y: 1 }, 5)).toBeNull();
    expect(obraEn(mapa, { x: 0, y: -1 })).toBeNull();
    expect(obraEn(mapa, { x: 0, y: 5 })).toBeNull();
  });
});

describe('moverse con las flechas', () => {
  it('a los lados, por el mismo año, hasta el borde', () => {
    expect(vecina(mapa, 3, 'derecha')).toBe(1);
    expect(vecina(mapa, 3, 'izquierda')).toBe(0);
    expect(vecina(mapa, 0, 'izquierda')).toBeNull();
    expect(vecina(mapa, 2, 'derecha')).toBeNull();
  });

  it('arriba y abajo, a la que cae más cerca en vertical, saltando los años sin obras', () => {
    expect(vecina(mapa, 1, 'antes')).toBe(4);
    expect(vecina(mapa, 0, 'despues')).toBe(5);
    expect(vecina(mapa, 2, 'despues')).toBe(6);
    expect(vecina(mapa, 6, 'antes')).toBe(1);
    expect(vecina(mapa, 5, 'despues')).toBeNull();
    expect(vecina(mapa, 4, 'antes')).toBeNull();
  });

  it('desde una obra que no existe no se va a ninguna parte', () => {
    expect(vecina(mapa, 99, 'antes')).toBeNull();
  });
});

describe('el dibujo de unas hojas', () => {
  it('es un solo trazo con un cuadrado por hoja', () => {
    expect(trazarHojas(mapa, [4, 0])).toBe('M-0.5 4h1v1h-1zM-2 2h1v1h-1z');
    expect(trazarHojas(mapa, [])).toBe('');
    expect(trazarHojas(mapa, [99])).toBe('');
  });
});
