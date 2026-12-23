import { describe, expect, it } from 'vitest';
import { enElCamino, parteDelTramo, saltosDe } from './toma.ts';

const caja = (x: number, y: number, ancho = 10, alto = 10) => ({ x, y, ancho, alto });

describe('lo que se mueve entre dos pasos', () => {
  it('es lo que ha cambiado de sitio, contado desde el sitio nuevo', () => {
    const antes = new Map([
      ['a', caja(0, 0)],
      ['b', caja(5, 5)],
    ]);
    const despues = new Map([
      ['a', caja(30, 0)],
      ['b', caja(5, 5.2)],
    ]);
    expect(saltosDe(antes, despues, () => null)).toEqual(new Map([['a', { x: -30, y: 0 }]]));
  });

  it('una parte que viaja con la pieza que la contiene no se mueve dos veces', () => {
    const antes = new Map([
      ['caja', caja(0, 0, 50, 50)],
      ['fija', caja(5, 5)],
      ['suelta', caja(10, 10)],
    ]);
    const despues = new Map([
      ['caja', caja(100, 0, 50, 50)],
      ['fija', caja(105, 5)],
      ['suelta', caja(130, 10)],
    ]);
    expect(saltosDe(antes, despues, (id) => (id === 'caja' ? null : 'caja'))).toEqual(
      new Map([
        ['caja', { x: -100, y: 0 }],
        ['suelta', { x: -20, y: 0 }],
      ]),
    );
  });

  it('se hereda también de quien contiene a la que la contiene, aunque esa acabe de aparecer', () => {
    const padres: Readonly<Record<string, string>> = { nieta: 'hija', hija: 'abuela' };
    const antes = new Map([
      ['abuela', caja(0, 0)],
      ['nieta', caja(2, 0)],
    ]);
    const despues = new Map([
      ['abuela', caja(40, 0)],
      ['hija', caja(41, 0)],
      ['nieta', caja(42, 0)],
    ]);
    expect(saltosDe(antes, despues, (id) => padres[id] ?? null)).toEqual(
      new Map([['abuela', { x: -40, y: 0 }]]),
    );
  });

  it('no cuenta lo que acaba de aparecer', () => {
    expect(saltosDe(new Map(), new Map([['a', caja(9, 9)]]), () => null)).toEqual(new Map());
  });
});

describe('el camino de un dato', () => {
  it('va de un punto a otro haciendo un arco', () => {
    const [desde, hacia] = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
    ];
    expect(enElCamino(desde, hacia, 0)).toEqual(desde);
    expect(enElCamino(desde, hacia, 1)).toEqual(hacia);
    const medio = enElCamino(desde, hacia, 0.5);
    expect(medio.x).toBeCloseTo(50);
    expect(medio.y).toBeCloseTo(-18);
  });

  it('se comba siempre hacia arriba, vaya hacia donde vaya', () => {
    const ida = enElCamino({ x: 0, y: 0 }, { x: 100, y: 40 }, 0.5);
    const vuelta = enElCamino({ x: 100, y: 40 }, { x: 0, y: 0 }, 0.5);
    expect(ida.y).toBeLessThan(20);
    expect(vuelta.x).toBeCloseTo(ida.x);
    expect(vuelta.y).toBeCloseTo(ida.y);
  });

  it('no se comba más de lo que cabe, ni se rompe si no va a ningún sitio', () => {
    expect(enElCamino({ x: 0, y: 0 }, { x: 2000, y: 0 }, 0.5).y).toBeCloseTo(-56);
    expect(enElCamino({ x: 3, y: 3 }, { x: 3, y: 3 }, 0.5)).toEqual({ x: 3, y: 3 });
  });

  it('empieza y acaba cuando dice su tramo', () => {
    expect(parteDelTramo([0, 0.5], 0.25)).toBe(0.5);
    expect(parteDelTramo([0.5, 1], 0.25)).toBe(0);
    expect(parteDelTramo([0, 0.5], 0.8)).toBe(1);
    expect(parteDelTramo([0.5, 0.5], 0.4)).toBe(0);
    expect(parteDelTramo([0.5, 0.5], 0.5)).toBe(1);
  });
});
