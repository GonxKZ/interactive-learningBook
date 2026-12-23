import { describe, expect, it } from 'vitest';
import { sitioDeLaNota } from './sitio-de-la-nota.ts';
import type { Punto } from './disposicion.ts';

/** Un texto que en 300 de ancho ocupa 60 de alto y, más estrecho, crece lo que mengua el ancho. */
const alto = (ancho: number): number => 18_000 / ancho;
const LIENZO = { izquierda: 0, derecha: 320, arriba: 0, abajo: 540 };
const pedir = (punto: Punto, evitar: readonly Punto[], lienzo = LIENZO) =>
  sitioDeLaNota({ punto, evitar, lienzo, ancho: 300, minimo: 130, aire: 12, alto });
/** Un trazo de arriba abajo. */
const recta = (x: number, desde: number, hasta: number): readonly Punto[] =>
  Array.from({ length: 40 }, (_, k) => ({ x, y: desde + ((hasta - desde) * k) / 39 }));

describe('dónde se pone la nota de una obra', () => {
  it('encima y centrada, si no tapa nada', () => {
    expect(pedir({ x: 160, y: 300 }, [])).toEqual({ x: 10, y: 228, ancho: 300 });
  });

  it('cerca de un borde no se sale', () => {
    expect(pedir({ x: 20, y: 300 }, []).x).toBe(0);
    expect(pedir({ x: 310, y: 300 }, []).x).toBe(20);
  });

  it('debajo, si el hilo solo sube', () => {
    expect(pedir({ x: 160, y: 300 }, recta(160, 0, 290))).toEqual({ x: 10, y: 312, ancho: 300 });
  });

  it('debajo también si encima se saldría de lo que se ve', () => {
    expect(pedir({ x: 160, y: 40 }, []).y).toBe(52);
    expect(pedir({ x: 160, y: 300 }, [], { ...LIENZO, arriba: 250 }).y).toBe(312);
  });

  it('a un lado y más estrecha, si el hilo sube por la derecha y baja por la izquierda', () => {
    const hilo = [...recta(200, 0, 290), ...recta(120, 310, 540)];
    const { x, y, ancho } = pedir({ x: 160, y: 300 }, hilo);
    expect({ x, ancho }).toEqual({ x: 0, ancho: 148 });
    expect(y + alto(ancho)).toBeCloseTo(300, 9);
  });

  it('por la derecha si el hilo sube y baja por la izquierda', () => {
    const hilo = [...recta(120, 0, 290), ...recta(120, 310, 540)];
    expect(pedir({ x: 160, y: 300 }, hilo)).toMatchObject({ x: 172, ancho: 148 });
  });

  it('no se estrecha por debajo del mínimo: si ya no cabe a un lado, tapa lo menos posible', () => {
    const hilo = [...recta(60, 0, 290), ...recta(60, 310, 340)];
    // A la izquierda quedan 48 y no se puede leer. A la derecha cabe entera sin tapar nada.
    expect(pedir({ x: 60, y: 300 }, hilo)).toMatchObject({ x: 72, ancho: 248 });
  });
});
