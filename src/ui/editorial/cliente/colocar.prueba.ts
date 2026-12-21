import { describe, expect, it } from 'vitest';
import { colocar } from './colocar.ts';
import type { Entorno } from './colocar.ts';

const movil: Entorno = {
  ventana: { ancho: 320, alto: 640 },
  reservaArriba: 0,
  margen: 8,
  separacion: 6,
  columna: { izquierda: 16, derecha: 304 },
};
const escritorio: Entorno = {
  ...movil,
  ventana: { ancho: 1440, alto: 900 },
  columna: { izquierda: 360, derecha: 1000 },
};
const panel = { anchoPreferido: 400, altoNatural: 300, altoMinimo: 160 };
const palabra = (arriba: number, izquierda = 100) => ({
  izquierda,
  derecha: izquierda + 60,
  arriba,
  abajo: arriba + 24,
});

describe('dónde se abre una ficha', () => {
  it('con sitio a la derecha del texto, se abre en el margen a la altura de la palabra', () => {
    expect(colocar(palabra(200, 500), escritorio, panel)).toEqual({
      modo: 'al-margen',
      x: 1006,
      y: 200,
      ancho: 400,
      altoMaximo: 692,
    });
  });

  it('en un móvil se abre debajo de la palabra, a lo ancho de la pantalla', () => {
    expect(colocar(palabra(100), movil, panel)).toEqual({
      modo: 'debajo',
      x: 8,
      y: 130,
      ancho: 304,
      altoMaximo: 502,
    });
  });

  it('si la palabra está abajo, se abre encima y no la tapa', () => {
    const resultado = colocar(palabra(560), movil, panel);
    expect(resultado).toEqual({ modo: 'encima', x: 8, y: 254, ancho: 304, altoMaximo: 300 });
  });

  it('si no cabe ni arriba ni abajo, pide desplazar la página hasta dejar la palabra arriba', () => {
    const bajo: Entorno = { ...movil, ventana: { ancho: 640, alto: 320 }, columna: null };
    expect(colocar(palabra(150), bajo, panel)).toEqual({ modo: 'desplazar', delta: 142 });
  });

  it('respeta la barra fija de arriba', () => {
    const conBarra: Entorno = { ...movil, reservaArriba: 52 };
    const resultado = colocar(palabra(70), conBarra, panel);
    expect(resultado).toMatchObject({ modo: 'debajo', y: 100 });
  });

  it('ya desplazada, si sigue sin caber, usa el lado con más sitio', () => {
    const bajo: Entorno = { ...movil, ventana: { ancho: 640, alto: 320 }, columna: null };
    expect(colocar(palabra(150), bajo, panel, { desplazar: false })).toMatchObject({
      modo: 'encima',
      altoMaximo: 136,
    });
  });

  it('sin palabra a la que anclarse, se abre de lado, pegado a la derecha', () => {
    expect(colocar(null, escritorio, panel)).toEqual({
      modo: 'lateral',
      x: 1032,
      y: 8,
      ancho: 400,
      altoMaximo: 884,
    });
  });
});
