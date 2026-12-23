import { describe, expect, it } from 'vitest';
import { lineasDe, medidas } from './componentes.ts';
import { componentesDe, filaDe, mudar, sacar, sinTablas, sitioDe, visitasEnTablas } from './tablas.ts';
import type { Combinacion, Tablas } from './tablas.ts';

const MEDIDAS = medidas(16);
const con = (lista: readonly (readonly [number, Combinacion])[]): Tablas =>
  lista.reduce(
    (actual, [indice, combinacion]) => mudar(actual, indice, combinacion, MEDIDAS).tablas,
    sinTablas(['posicion', 'velocidad']),
  );
const MOVIL = { posicion: 1, velocidad: 2 };

describe('las tablas', () => {
  it('juntan a las que tienen justo lo mismo, en el orden en que llegan', () => {
    const { tablas, registro, consulta } = con([
      [0, MOVIL],
      [1, { posicion: 3 }],
      [2, { velocidad: 5, posicion: 4 }],
    ]);
    expect(tablas.map(({ componentes }) => componentes)).toEqual([['posicion', 'velocidad'], ['posicion']]);
    expect(tablas[0]?.filas.map(({ indice }) => indice)).toEqual([0, 2]);
    expect(registro).toEqual([
      { tabla: 0, fila: 0 },
      { tabla: 1, fila: 0 },
      { tabla: 0, fila: 1 },
    ]);
    expect(consulta.encajan).toEqual([0]);
  });
});

describe('mudarse', () => {
  const tres = con([
    [0, { ...MOVIL, dibujo: 10 }],
    [1, { ...MOVIL, dibujo: 11 }],
    [2, { ...MOVIL, dibujo: 12 }],
  ]);

  it('se lleva todo lo suyo, y la última fila tapa el hueco', () => {
    const mudanza = mudar(tres, 0, { ...MOVIL, dibujo: 10, veneno: 7 }, MEDIDAS);
    expect(mudanza).toMatchObject({
      desde: { tabla: 0, fila: 0 },
      hacia: { tabla: 1, fila: 0 },
      nueva: true,
      equipaje: 32,
      tapa: 2,
      // Tres componentes suyos y tres de la que tapa el hueco.
      movimiento: { copias: 6, bytes: 64 },
    });
    expect(mudanza.tablas.tablas[0]?.filas.map(({ indice }) => indice)).toEqual([2, 1]);
    expect(sitioDe(mudanza.tablas, 2)).toEqual({ tabla: 0, fila: 0 });
    expect(filaDe(mudanza.tablas, 0)?.valores).toEqual({ ...MOVIL, dibujo: 10, veneno: 7 });
    expect(mudanza.tablas.consulta.encajan).toEqual([0, 1]);
  });

  it('si era la última, no hay hueco que tapar', () => {
    const mudanza = mudar(tres, 2, MOVIL, MEDIDAS);
    // Deja el dibujo: solo copia la posición y la velocidad.
    expect(mudanza).toMatchObject({ equipaje: 16, tapa: null, movimiento: { copias: 2, bytes: 16 } });
    expect(mudanza.tablas.tablas[0]?.filas).toHaveLength(2);
  });

  it('a una tabla que ya existe, aunque esté vacía', () => {
    const ida = mudar(con([[0, MOVIL]]), 0, { posicion: 1 }, MEDIDAS).tablas;
    expect(ida.tablas[0]?.filas).toEqual([]);
    const vuelta = mudar(ida, 0, MOVIL, MEDIDAS);
    expect(vuelta).toMatchObject({ nueva: false, hacia: { tabla: 0, fila: 0 } });
    expect(vuelta.tablas.tablas).toHaveLength(2);
  });

  it('sin nada, también tiene su tabla', () => {
    const { tablas, movimiento } = mudar(tres, 1, {}, MEDIDAS);
    expect(componentesDe(tablas, 1)).toEqual([]);
    expect(sitioDe(tablas, 1)).toEqual({ tabla: 1, fila: 0 });
    // Lo único que se copia es la fila que tapa el hueco.
    expect(movimiento).toMatchObject({ copias: 3, bytes: 32 });
  });
});

describe('sacar', () => {
  it('borra la fila y la olvida el registro', () => {
    const dos = con([
      [0, MOVIL],
      [1, MOVIL],
    ]);
    const { tablas, tapa, hacia } = sacar(dos, 0, MEDIDAS);
    expect(tablas.registro).toEqual([null, { tabla: 0, fila: 0 }]);
    expect({ tapa, hacia }).toEqual({ tapa: 1, hacia: null });
    expect(filaDe(tablas, 0)).toBeUndefined();
    expect(componentesDe(tablas, 0)).toEqual([]);
  });

  it('a quien no está, nada', () => {
    const una = con([[0, MOVIL]]);
    expect(sacar(una, 4, MEDIDAS)).toMatchObject({ tablas: una, tapa: null, movimiento: { bytes: 0 } });
  });
});

describe('la consulta', () => {
  it('pasa por las tablas que encajan y solo lee las columnas que pide', () => {
    const mundo = con([
      [0, { posicion: 1 }],
      [1, { ...MOVIL, dibujo: 3 }],
      [2, MOVIL],
      [3, { ...MOVIL, dibujo: 4 }],
    ]);
    const visitas = visitasEnTablas(mundo, MEDIDAS);
    expect(visitas.map(({ indice, tabla, fila }) => [indice, tabla, fila])).toEqual([
      [1, 1, 0],
      [3, 1, 1],
      [2, 2, 0],
    ]);
    const arrays = new Set(visitas.flatMap(({ toques }) => toques.map(({ array }) => array)));
    expect(arrays).toEqual(
      new Set([
        'tabla-1/entidades',
        'tabla-1/posicion',
        'tabla-1/velocidad',
        'tabla-2/entidades',
        'tabla-2/posicion',
        'tabla-2/velocidad',
      ]),
    );
    expect(lineasDe(visitas.flatMap(({ toques }) => toques)).size).toBe(6);
  });
});
