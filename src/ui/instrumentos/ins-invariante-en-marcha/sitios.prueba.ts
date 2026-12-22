import { describe, expect, it } from 'vitest';
import { FILAS, primeraALaVista, trozo } from './sitios.ts';

const suelo = { ancho: 1000, alto: 400 };

describe('el sitio de cada trozo', () => {
  it('los cuadrados puestos en fila ocupan lo largo', () => {
    expect(trozo(suelo, { x: 0, y: 0, lado: 400, cuantos: 2, hacia: 'derecha' })).toEqual({
      left: '0%',
      top: '0%',
      width: '80%',
      height: '100%',
    });
  });

  it('los que bajan ocupan lo alto', () => {
    expect(trozo(suelo, { x: 800, y: 0, lado: 200, cuantos: 2, hacia: 'abajo' })).toEqual({
      left: '80%',
      top: '0%',
      width: '20%',
      height: '100%',
    });
  });

  it('una tira ocupa lo que mide', () => {
    expect(trozo(suelo, { x: 500, y: 100, ancho: 250, alto: 100 })).toEqual({
      left: '50%',
      top: '25%',
      width: '25%',
      height: '25%',
    });
  });
});

it('se leen las últimas vueltas que caben', () => {
  expect([0, FILAS, FILAS + 1, 100].map(primeraALaVista)).toEqual([0, 0, 1, 100 - FILAS]);
});
