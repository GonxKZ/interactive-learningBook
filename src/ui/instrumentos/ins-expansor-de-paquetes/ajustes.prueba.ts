import { describe, expect, it } from 'vitest';
import type { Configuracion } from '#dominio/instrumentos/ins-expansor-de-paquetes/estado.ts';
import { PAQUETES, ponerElPaquete, ponerElTexto } from './ajustes.ts';

const ANTES: Configuracion = { texto: 'f(n...)', elementos: ['a', 'b', 'c'] };

describe('lo que se escribe', () => {
  it('se queda tal cual, sin los blancos de los lados', () => {
    expect(ponerElTexto(ANTES, ' f(g(n)...) ')).toEqual({ ...ANTES, texto: 'f(g(n)...)' });
  });

  it('si no se entiende, se dice por qué', () => {
    expect(ponerElTexto(ANTES, 'f(n)')).toEqual({
      error: 'Hay una `n` sin puntos. Son varias cosas, y falta decir qué hacer con cada una.',
    });
  });

  it('si lo que queda no va a caber, también', () => {
    expect(ponerElTexto(ANTES, 'f(g(h(k(n...) + n...) + n...) + n...)')).toEqual({
      error: 'Lo que queda no cabría en la página. Prueba con algo más corto.',
    });
  });
});

describe('el paquete', () => {
  it('se elige por su nombre, y si no lo hay se queda el que estaba', () => {
    expect(ponerElPaquete(ANTES, 'vacio').elementos).toEqual([]);
    expect(ponerElPaquete(ANTES, 'numeros').elementos).toEqual(PAQUETES.numeros);
    expect(ponerElPaquete(ANTES, 'otro')).toBe(ANTES);
  });
});
