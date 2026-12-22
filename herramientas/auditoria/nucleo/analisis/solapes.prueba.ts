import { describe, expect, it } from 'vitest';
import { caja, control, elemento, instantanea, trozo } from '../_pruebas/fabrica.ts';
import type { Control, Desplazable, TrozoDeTexto } from '../instantanea.ts';
import { solapes } from './solapes.ts';

const elementos = ['#a', '#b', '#c', '#d'].map((selector) => elemento(selector));

describe('textos que se pisan', () => {
  it('dos rótulos de flujos distintos cuya tinta se cruza', () => {
    const defectos = solapes(
      instantanea({
        elementos,
        textos: [
          trozo(0, caja(0, 0, 50, 10), { texto: 'L1d' }),
          trozo(1, caja(40, 6, 50, 10), { texto: 'L1i' }),
        ],
      }),
    );
    expect(defectos).toHaveLength(1);
    expect(defectos[0]?.clase).toBe('solape');
    expect(defectos[0]?.mensaje).toBe('«L1d» y «L1i» se pisan: 10 × 4 px en común');
    expect(defectos[0]?.implicados.map(({ selector }) => selector)).toEqual(['#a', '#b']);
    expect(defectos[0]?.implicados[0]?.caja).toEqual(caja(0, 0, 50, 10));
  });

  it('las líneas de un mismo párrafo con interlineado apretado no chocan', () => {
    const textos = [
      trozo(0, caja(0, 0, 50, 12), { grupo: 'p' }),
      trozo(1, caja(0, 8, 50, 12), { grupo: 'p' }),
    ];
    expect(solapes(instantanea({ elementos, textos }))).toEqual([]);
  });

  it('dos tintas que solo se rozan no chocan', () => {
    const textos = [
      trozo(0, caja(0, 0, 50, 10)),
      trozo(1, caja(48.5, 0, 50, 10)),
      trozo(2, caja(0, 8.5, 50, 10)),
    ];
    expect(solapes(instantanea({ elementos, textos }))).toEqual([]);
  });

  it('varios trozos de los mismos dos elementos dan un solo defecto, con todo lo que comparten', () => {
    const textos = [
      trozo(0, caja(0, 0, 50, 10)),
      trozo(0, caja(0, 20, 50, 10)),
      trozo(1, caja(40, 0, 50, 10)),
      trozo(1, caja(40, 20, 50, 10)),
    ];
    const defectos = solapes(instantanea({ elementos, textos }));
    expect(defectos).toHaveLength(1);
    expect(defectos[0]?.mensaje).toBe('«texto 0» y «texto 1» se pisan en 2 sitios; el mayor, de 10 × 10 px');
    expect(defectos[0]?.implicados[0]?.caja).toEqual(caja(0, 0, 50, 30));
  });

  it('una ficha abierta en la capa superior puede tapar el texto de debajo', () => {
    const textos = [trozo(0, caja(0, 0, 50, 10), { enCapaSuperior: true }), trozo(1, caja(10, 0, 50, 10))];
    expect(solapes(instantanea({ elementos, textos }))).toEqual([]);
  });

  describe('dentro de algo que se desplaza', () => {
    /** Deja ver de 100 a 150. Lo que esté por encima ha quedado arriba. */
    const rollo = { elemento: 3, caja: caja(0, 100, 200, 50) };
    const dentro = (elemento: number, y: number) =>
      trozo(elemento, caja(0, y, 50, 20), { enDesplazable: true, desplazables: [rollo] });
    const cuantos = (...textos: readonly TrozoDeTexto[]) =>
      solapes(instantanea({ elementos, textos })).length;

    it('lo que ha quedado arriba no pisa a lo que hay fuera', () => {
      expect(cuantos(dentro(0, 40), trozo(1, caja(0, 40, 50, 20)))).toBe(0);
      expect(cuantos(dentro(0, 90), trozo(1, caja(0, 85, 50, 14)))).toBe(0);
    });

    it('lo que asoma sí puede pisarlo', () => {
      expect(cuantos(dentro(0, 90), trozo(1, caja(0, 85, 50, 20)))).toBe(1);
    });

    it('dos que se desplazan juntos se pisan aunque ahora no se vean', () => {
      expect(cuantos(dentro(0, 40), dentro(1, 50))).toBe(1);
    });

    it('con los controles pasa lo mismo', () => {
      const boton = (elemento: number, desplazables: readonly Desplazable[]) =>
        control(elemento, caja(0, 40, 50, 20), { desplazables });
      const choques = (a: Control, b: Control) =>
        solapes(instantanea({ elementos, controles: [a, b] })).length;
      expect(choques(boton(0, [rollo]), boton(1, []))).toBe(0);
      expect(choques(boton(0, [rollo]), boton(1, [rollo]))).toBe(1);
    });
  });

  it('lo fijo no se compara con lo que se desplaza por debajo', () => {
    const textos = [trozo(0, caja(0, 0, 50, 10), { fijo: true }), trozo(1, caja(10, 0, 50, 10))];
    expect(solapes(instantanea({ elementos, textos }))).toEqual([]);
  });

  it('dos textos de la misma ficha sí se comparan entre sí', () => {
    const textos = [
      trozo(0, caja(0, 0, 50, 10), { enCapaSuperior: true }),
      trozo(1, caja(10, 0, 50, 10), { enCapaSuperior: true }),
    ];
    expect(solapes(instantanea({ elementos, textos }))).toHaveLength(1);
  });
});

describe('textos sobre controles', () => {
  it('un texto que cae sobre un botón ajeno', () => {
    const defectos = solapes(
      instantanea({
        elementos,
        textos: [trozo(0, caja(0, 0, 80, 12), { texto: 'Nota al margen' })],
        controles: [control(1, caja(60, 0, 44, 44))],
      }),
    );
    expect(defectos.map(({ mensaje }) => mensaje)).toEqual([
      '«Nota al margen» y #b se pisan: 20 × 12 px en común',
    ]);
  });

  it('el texto de un botón, o de un control que lo contiene, es suyo', () => {
    const textos = [trozo(0, caja(0, 0, 80, 12), { control: 2 })];
    const controles = [control(1, caja(0, 0, 100, 44)), control(2, caja(0, 0, 90, 20), { dentroDe: 1 })];
    expect(solapes(instantanea({ elementos, textos, controles }))).toEqual([]);
  });

  it('un enlace en la misma línea que el texto no lo pisa aunque las cajas se toquen', () => {
    const textos = [trozo(0, caja(0, 0, 80, 12), { grupo: 'p' })];
    const controles = [control(1, caja(0, 10, 40, 20), { grupo: 'p', enLinea: true })];
    expect(solapes(instantanea({ elementos, textos, controles }))).toEqual([]);
  });

  it('las piezas de un dibujo se miden con su geometría, no con su caja', () => {
    const textos = [trozo(0, caja(0, 0, 80, 12), { enSvg: true })];
    const controles = [control(1, caja(0, 0, 200, 200), { enSvg: true, pieza: true })];
    expect(solapes(instantanea({ elementos, textos, controles }))).toEqual([]);
  });
});

describe('controles que se pisan', () => {
  it('dos botones uno encima del otro dan un solo defecto, aunque sus textos también se crucen', () => {
    const defectos = solapes(
      instantanea({
        elementos,
        textos: [
          trozo(2, caja(5, 15, 30, 12), { control: 0 }),
          trozo(3, caja(25, 15, 30, 12), { control: 1 }),
        ],
        controles: [control(0, caja(0, 0, 44, 44)), control(1, caja(20, 0, 44, 44))],
      }),
    );
    expect(defectos.map(({ mensaje }) => mensaje)).toEqual(['#a y #b se pisan: 24 × 44 px en común']);
  });

  it('un control dentro de otro no lo pisa', () => {
    const controles = [control(0, caja(0, 0, 100, 44)), control(1, caja(10, 10, 20, 20), { dentroDe: 0 })];
    expect(solapes(instantanea({ elementos, controles }))).toEqual([]);
  });
});
