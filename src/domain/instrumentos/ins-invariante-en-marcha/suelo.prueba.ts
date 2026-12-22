import { describe, expect, it } from 'vitest';
import type { Configuracion, Ejecucion } from './bucle.ts';
import { darVuelta, empezar } from './bucle.ts';
import { cortarSuelo } from './suelo.ts';

function hastaElFinal(configuracion: Partial<Configuracion>): Ejecucion {
  let ejecucion = empezar({
    a: 1071,
    b: 462,
    cuerpo: 'resto',
    guarda: 'b-distinto-de-cero',
    ...configuracion,
  });
  while (ejecucion.fin === null) ejecucion = darVuelta(ejecucion);
  return ejecucion;
}

describe('el suelo que hay detrás de la cuenta', () => {
  it('corta dos cuadrados de 462, tres de 147 y siete de 21', () => {
    expect(cortarSuelo(hastaElFinal({}))).toEqual({
      ancho: 1071,
      alto: 462,
      cortes: [
        { x: 0, y: 0, lado: 462, cuantos: 2, hacia: 'derecha' },
        { x: 924, y: 0, lado: 147, cuantos: 3, hacia: 'abajo' },
        { x: 924, y: 441, lado: 21, cuantos: 7, hacia: 'derecha' },
      ],
      queda: null,
    });
  });

  it('a media cuenta enseña la tira que falta', () => {
    const una = darVuelta(empezar({ a: 1071, b: 462, cuerpo: 'resto', guarda: 'b-distinto-de-cero' }));
    expect(cortarSuelo(una)?.queda).toEqual({ x: 924, y: 0, ancho: 147, alto: 462 });
  });

  it('antes de empezar, queda todo', () => {
    const nueva = empezar({ a: 1071, b: 462, cuerpo: 'resto', guarda: 'b-distinto-de-cero' });
    expect(cortarSuelo(nueva)).toEqual({
      ancho: 1071,
      alto: 462,
      cortes: [],
      queda: { x: 0, y: 0, ancho: 1071, alto: 462 },
    });
  });

  it('con el lado corto delante, la primera vuelta no corta nada', () => {
    const suelo = cortarSuelo(hastaElFinal({ a: 462, b: 1071 }));
    expect(suelo?.cortes).toEqual([
      { x: 0, y: 0, lado: 1071, cuantos: 0, hacia: 'derecha' },
      { x: 0, y: 0, lado: 462, cuantos: 2, hacia: 'abajo' },
      { x: 0, y: 924, lado: 147, cuantos: 3, hacia: 'derecha' },
      { x: 441, y: 924, lado: 21, cuantos: 7, hacia: 'abajo' },
    ]);
  });

  it('las restas cortan los mismos cuadrados de uno en uno, y el último queda sin cortar', () => {
    const suelo = cortarSuelo(hastaElFinal({ cuerpo: 'restas', guarda: 'a-distinto-de-b' }));
    expect(suelo?.cortes.map(({ lado, cuantos }) => [lado, cuantos])).toEqual([
      [462, 1],
      [462, 1],
      [147, 1],
      [147, 1],
      [147, 1],
      [21, 1],
      [21, 1],
      [21, 1],
      [21, 1],
      [21, 1],
      [21, 1],
    ]);
    expect(suelo?.queda).toEqual({ x: 1050, y: 441, ancho: 21, alto: 21 });
  });

  it('no queda nada, se acabe el suelo por el ancho o por el alto', () => {
    expect(cortarSuelo(hastaElFinal({ a: 6, b: 3 }))?.queda).toBeNull();
    expect(cortarSuelo(hastaElFinal({ a: 4, b: 8 }))?.queda).toBeNull();
  });

  it('con un cuadrado, las restas se lo quitan a b, y el corte va hacia abajo', () => {
    const suelo = cortarSuelo(hastaElFinal({ a: 6, b: 6, cuerpo: 'restas' }));
    expect(suelo?.cortes).toEqual([{ x: 0, y: 0, lado: 6, cuantos: 1, hacia: 'abajo' }]);
    expect(suelo?.queda).toBeNull();
  });

  it('un cuerpo que no corta cuadrados no tiene suelo', () => {
    expect(cortarSuelo(hastaElFinal({ cuerpo: 'cociente' }))).toBeNull();
  });

  it('sin una de las dos medidas no hay suelo que cubrir', () => {
    expect(cortarSuelo(hastaElFinal({ a: 5, b: 0 }))).toBeNull();
    expect(cortarSuelo(hastaElFinal({ a: 0, b: 5 }))).toBeNull();
  });
});
