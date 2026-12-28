/** Por el cable pasa lo mismo, y lo que cambia es quién espera al que falta. */
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  avanzar,
  comoEsta,
  cuantosEsperan,
  FOTOS,
  fotosParadas,
  hanSalidoTodos,
  hileraNueva,
  PROTOCOLOS,
  TROZOS,
  VUELTA,
} from './hilera.ts';
import type { Hilera } from './hilera.ts';

const hastaElFinal = (sePierden: readonly number[]): Hilera => {
  let hilera = hileraNueva(sePierden);
  while (!hanSalidoTodos(hilera)) hilera = avanzar(hilera);
  return hilera;
};
const tras = (momentos: number, sePierden: readonly number[]): Hilera => {
  let hilera = hileraNueva(sePierden);
  for (let i = 0; i < momentos; i += 1) hilera = avanzar(hilera);
  return hilera;
};

describe('se pierde un trozo de la foto A', () => {
  const PERDIDO = 3;
  it('HTTP/2 para las tres fotos, y los otros dos, solo la suya', () => {
    const hilera = hastaElFinal([PERDIDO]);
    expect(fotosParadas(hilera, 'http2')).toEqual(FOTOS);
    expect(fotosParadas(hilera, 'http1')).toEqual(['a']);
    expect(fotosParadas(hilera, 'http3')).toEqual(['a']);
  });
  it('justo antes de que vuelva, en HTTP/2 espera todo lo que ha llegado detrás', () => {
    const hilera = tras(PERDIDO + VUELTA, [PERDIDO]);
    expect(PROTOCOLOS.map((protocolo) => cuantosEsperan(hilera, protocolo))).toEqual([1, VUELTA - 1, 1]);
    const vuelve = avanzar(hilera);
    expect(PROTOCOLOS.map((protocolo) => cuantosEsperan(vuelve, protocolo))).toEqual([0, 0, 0]);
  });
});

test.prop([fc.uniqueArray(fc.integer({ min: 0, max: TROZOS - 1 }), { maxLength: 4 })])(
  'al final se ha entregado todo, y ningún protocolo espera más que HTTP/2',
  (sePierden) => {
    let hilera = hileraNueva(sePierden);
    while (!hanSalidoTodos(hilera)) {
      hilera = avanzar(hilera);
      expect(cuantosEsperan(hilera, 'http3')).toBeLessThanOrEqual(cuantosEsperan(hilera, 'http2'));
      expect(cuantosEsperan(hilera, 'http1')).toBe(cuantosEsperan(hilera, 'http3'));
    }
    for (const protocolo of PROTOCOLOS)
      for (let trozo = 0; trozo < TROZOS; trozo += 1)
        expect(comoEsta(hilera, protocolo, trozo)).toBe('entregado');
    const llegan = hilera.cable.filter((paso) => paso?.llega === true).map((paso) => paso?.trozo);
    expect(new Set(llegan).size).toBe(TROZOS);
    expect(llegan).toHaveLength(TROZOS);
  },
);

it('si se pierde el último, el cable se queda callado hasta que vuelve', () => {
  const hilera = hastaElFinal([TROZOS - 1]);
  expect(hilera.cable.filter((paso) => paso === null)).toHaveLength(VUELTA - 1);
  expect(fotosParadas(hilera, 'http2')).toEqual([]);
});

it('se puede perder también la segunda vez', () => {
  const vuelve = tras(VUELTA, [0]);
  const otraVez = avanzar(vuelve, true);
  expect(otraVez.cable.at(-1)).toEqual({ trozo: 0, llega: false, repetido: true });
  expect(otraVez.porRepetir).toEqual([{ trozo: 0, cuando: 2 * VUELTA }]);
});
