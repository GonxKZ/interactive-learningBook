import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { hiloDeObra, momentosDe, prepararHilos } from './hilo.ts';
import type { Paso } from './hilo.ts';
import type { Momento, Respuesta, Respuestas } from './respuestas.ts';

const momento = (k: number, obras: readonly number[] = [k]): Momento => ({
  id: `ms-${k}`,
  anio: 1936 + k,
  titulo: `Momento ${k}`,
  asunto: 'Asunto',
  obras,
  capitulo: null,
});
const va = (desde: number, hacia: number): Respuesta => ({ desde, hacia, porQue: `${desde} a ${hacia}` });
const grafo = (cuantos: number, ...respuestas: readonly Respuesta[]): Respuestas => ({
  momentos: Array.from({ length: cuantos }, (_, k) => momento(k)),
  respuestas,
  sucesiones: [],
});
const paradas = (pasos: readonly Paso[]): readonly number[] => pasos.map((paso) => paso.momento);

describe('el hilo que pasa por un momento', () => {
  it('va del más antiguo al más reciente, con la respuesta que une cada paso con el siguiente', () => {
    const hilos = prepararHilos(grafo(4, va(0, 1), va(1, 2), va(2, 3)));
    for (const k of [0, 1, 2, 3]) expect(paradas(hilos.por(k))).toEqual([0, 1, 2, 3]);
    expect(hilos.por(1).map(({ sigue }) => sigue?.porQue ?? null)).toEqual(['0 a 1', '1 a 2', '2 a 3', null]);
  });

  it('entre varias líneas elige la más larga', () => {
    const hilos = prepararHilos(grafo(6, va(0, 4), va(1, 2), va(2, 4), va(4, 5)));
    expect(paradas(hilos.por(4))).toEqual([1, 2, 4, 5]);
    expect(paradas(hilos.por(0))).toEqual([0, 4, 5]);
  });

  it('a igual longitud, la que empieza antes y la que llega más tarde', () => {
    const hilos = prepararHilos(grafo(5, va(1, 2), va(0, 2), va(2, 3), va(2, 4)));
    expect(paradas(hilos.por(2))).toEqual([0, 2, 4]);
  });

  it('en cada paso cuenta las respuestas que quedan fuera del hilo', () => {
    const hilos = prepararHilos(grafo(5, va(1, 2), va(0, 2), va(2, 3), va(2, 4)));
    expect(hilos.por(2).map(({ otras }) => otras.map(({ porQue }) => porQue))).toEqual([
      [],
      ['1 a 2', '2 a 3'],
      [],
    ]);
  });

  it('un momento sin respuestas va solo, y uno que no existe no tiene hilo', () => {
    const hilos = prepararHilos(grafo(2));
    expect(hilos.por(1)).toEqual([{ momento: 1, sigue: null, otras: [] }]);
    expect(hilos.por(7)).toEqual([]);
  });

  const respuestasAlAzar = fc
    .array(fc.tuple(fc.nat(11), fc.nat(11)), { maxLength: 30 })
    .map((pares) => pares.filter(([a, b]) => a < b).map(([a, b]) => va(a, b)));

  test.prop([respuestasAlAzar, fc.nat(11)])(
    'es una línea sin saltos, pasa por el momento y nadie la mejora',
    (lista, k) => {
      const pasos = prepararHilos(grafo(12, ...lista)).por(k);
      expect(paradas(pasos)).toContain(k);
      pasos.forEach((paso, n) => {
        const siguiente = pasos[n + 1];
        expect(paso.sigue === null).toBe(siguiente === undefined);
        if (paso.sigue !== null)
          expect([paso.sigue.desde, paso.sigue.hacia]).toEqual([paso.momento, siguiente?.momento]);
      });
      const masLarga = (desde: number, sentido: 'desde' | 'hacia'): number =>
        Math.max(
          0,
          ...lista
            .filter((una) => una[sentido] === desde)
            .map((una) => 1 + masLarga(sentido === 'desde' ? una.hacia : una.desde, sentido)),
        );
      expect(pasos).toHaveLength(masLarga(k, 'desde') + masLarga(k, 'hacia') + 1);
    },
  );
});

describe('el hilo de una obra', () => {
  const datos: Respuestas = {
    momentos: [momento(0, [7]), momento(1, [8]), momento(2, [7, 9]), momento(3, [8])],
    respuestas: [va(0, 1), va(1, 3)],
    sucesiones: [],
  };
  const hilos = prepararHilos(datos);

  it('sabe qué momentos documenta', () => {
    expect(momentosDe(datos, 7)).toEqual([0, 2]);
    expect(momentosDe(datos, 5)).toEqual([]);
  });

  it('es el más largo de los suyos, y ninguno si no documenta nada', () => {
    expect(paradas(hiloDeObra(datos, hilos, 7))).toEqual([0, 1, 3]);
    expect(paradas(hiloDeObra(datos, hilos, 9))).toEqual([2]);
    expect(hiloDeObra(datos, hilos, 5)).toEqual([]);
  });
});
