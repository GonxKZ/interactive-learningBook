/**
 * Lo que guarda cada casilla y por dónde pasa el programa, contra la cuenta hecha a mano, y los números de los relatos que
 * no se ven en el dibujo: lo que cuesta un año de minutos y lo que se lee a mitad de un cambio.
 */
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  REPOSO,
  estadoDelPaso,
  hasta,
  tramoDe,
  ultimoUno,
} from '#contenido/laminas/lam-fenwick-por-bits/casos.ts';
import { RELATOS } from '#contenido/laminas/lam-fenwick-por-bits/relatos.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';

const sumar = (cuales: readonly number[]): number => cuales.reduce((total, uno) => total + uno, 0);
const en = (lista: readonly number[], posicion: number): number => lista[posicion - 1] ?? NaN;
const lasDeSumar = (k: number): readonly number[] => (k === 0 ? [] : [k, ...lasDeSumar(k - ultimoUno(k))]);
const lasDeCambiar = (k: number, cuantas: number): readonly number[] =>
  k > cuantas ? [] : [k, ...lasDeCambiar(k + ultimoUno(k), cuantas)];
const NUMEROS = REPOSO.numeros.map(Number);
const textoDe = (pieza: string): string =>
  (RELATOS[pieza]?.apartados ?? []).flatMap(({ parrafos }) => parrafos).join(' ');

describe('las casillas', () => {
  it('guarda cada una la suma de los que acaban en ella', () => {
    expect(REPOSO.guarda).toEqual(
      hasta(16).map((k) => sumar(tramoDe(k).map((posicion) => en(NUMEROS, posicion)))),
    );
  });

  test.prop([fc.integer({ min: 1, max: 100_000 })])(
    'las de sumar juntan los k primeros, sin repetir',
    (k) => {
      const tramos = lasDeSumar(k).map((casilla) => [casilla - ultimoUno(casilla) + 1, casilla] as const);
      expect(tramos[0]?.[1]).toBe(k);
      expect(tramos.at(-1)?.[0]).toBe(1);
      expect(tramos.slice(1).map(([, acaba]) => acaba)).toEqual(
        tramos.slice(0, -1).map(([empieza]) => empieza - 1),
      );
    },
  );

  test.prop([
    fc
      .integer({ min: 1, max: 400 })
      .chain((cuantas) => fc.tuple(fc.constant(cuantas), fc.integer({ min: 1, max: cuantas }))),
  ])('las de cambiar son las que lo llevan, y ninguna más', ([cuantas, sitio]) => {
    expect(lasDeCambiar(sitio, cuantas)).toEqual(
      hasta(cuantas).filter((casilla) => casilla >= sitio && casilla - ultimoUno(casilla) < sitio),
    );
  });
});

describe('lo que dicen los relatos', () => {
  it('cada número está en tres casillas de media', () => {
    expect(sumar(hasta(16).map((k) => lasDeCambiar(k, 16).length)) / 16).toBe(3);
  });

  it('a mitad de un cambio, un tramo que no lleva el quinto puede salir mal', () => {
    const aMedias = REPOSO.guarda.map((suma, i) => suma + (i === 4 || i === 5 ? 3 : 0));
    const hastaEl = (k: number): number => sumar(lasDeSumar(k).map((casilla) => en(aMedias, casilla)));
    expect([hastaEl(13) - hastaEl(6), sumar(NUMEROS.slice(6, 13))]).toEqual([35, 38]);
    expect(textoDe('numeros')).toContain('puede llevarse 35 en vez de 38');
  });

  it('con un año de minutos', () => {
    const [cuantos, casillas] = [525_600, textoDe('casillas')];
    let [deUnaPasada, deUnoEnUno, masLee, masCorrige] = [0, 0, 0, 0];
    for (let k = 1; k <= cuantos; k += 1) {
      deUnaPasada += k + ultimoUno(k) <= cuantos ? 2 : 1;
      let [lee, corrige] = [0, 0];
      for (let j = k; j > 0; j -= ultimoUno(j)) lee += 1;
      for (let j = k; j <= cuantos; j += ultimoUno(j)) corrige += 1;
      deUnoEnUno += corrige;
      masLee = Math.max(masLee, lee);
      masCorrige = Math.max(masCorrige, corrige);
    }
    expect([masLee, masCorrige]).toEqual([19, 20]);
    expect(casillas).toContain(`${numeroEscrito(deUnaPasada)} sumas en vez de ${numeroEscrito(deUnoEnUno)}`);
  });

  it('restando siempre 1 salen 120, con el primero contado cuatro veces', () => {
    const { cuenta, veces } = estadoDelPaso('de-uno-en-uno', 3);
    expect([cuenta, veces[1]]).toEqual(['120', 4]);
    expect(textoDe('casillas/impares')).toContain(
      '120 donde había 61, con el primer número contado cuatro veces',
    );
  });
});
