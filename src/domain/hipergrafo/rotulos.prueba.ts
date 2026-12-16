import { describe, expect, it } from 'vitest';
import { colocarRotulos, conflicto } from './rotulos.ts';
import type { Caja, Rotulo } from './rotulos.ts';

/** Una caja que empieza en `anio` desplazada `desde` unidades y acaba desplazada `hasta`. */
const caja = (anio: number, desde: number, hasta: number): Caja => ({
  izquierda: { anio, desfase: desde },
  derecha: { anio, desfase: hasta },
});

/** Rótulo de ancho fijo a la derecha de su marca, separado una unidad; y su alternativa a la izquierda. */
const rotulo = (id: string, anio: number, ancho: number, carril = 'fila'): Rotulo => ({
  id,
  carril,
  candidatos: [
    { lado: 'derecha', caja: caja(anio, 1, 1 + ancho) },
    { lado: 'izquierda', caja: caja(anio, -1 - ancho, -1) },
  ],
});

const SIN_LIMITES = {
  izquierda: { anio: 0, desfase: -1000 },
  derecha: { anio: 100, desfase: 1000 },
};

describe('el conflicto entre dos cajas', () => {
  it('es el intervalo de acercamientos en que están más cerca de lo permitido', () => {
    // [1, 11] contra [2k + 1, 2k + 11]: se separan cuando 2k + 1 ≥ 11.
    expect(conflicto(caja(0, 1, 11), caja(2, 1, 11), 0)).toEqual({ desde: 0, hasta: 5 });
    // Con una holgura de 2 unidades hace falta 2k + 1 ≥ 13.
    expect(conflicto(caja(0, 1, 11), caja(2, 1, 11), 2)).toEqual({ desde: 0, hasta: 6 });
  });

  it('puede empezar más allá de cero: dos cajas que se cruzan al alejarse', () => {
    // [1, 11] contra [2k − 11, 2k − 1]: chocan cuando 2k − 1 > 1 y 2k − 11 < 11.
    expect(conflicto(caja(0, 1, 11), caja(2, -11, -1), 0)).toEqual({ desde: 1, hasta: 11 });
  });

  it('al alejarse del todo, todas las cajas caen sobre su año y chocan', () => {
    expect(conflicto(caja(0, 1, 2), caja(5, 1, 2), 0)).toEqual({ desde: 0, hasta: 0.2 });
  });

  it('no existe entre cajas que nunca se acercan', () => {
    expect(conflicto(caja(0, 1, 2), caja(5, 3, 4), 0)).toBeNull();
    expect(conflicto(caja(0, -3, -1), caja(0, 1, 3), 0)).toBeNull();
  });

  it('es para siempre entre dos cajas que se pisan en el mismo año', () => {
    expect(conflicto(caja(3, 0, 4), caja(3, 2, 6), 0)).toEqual({ desde: 0, hasta: Number.POSITIVE_INFINITY });
  });

  it('a la distancia justa de la holgura ya no hay conflicto', () => {
    expect(conflicto(caja(3, 0, 4), caja(3, 6, 8), 2)).toBeNull();
    expect(conflicto(caja(3, 0, 4), caja(3, 6, 8), 2.5)).toEqual({
      desde: 0,
      hasta: Number.POSITIVE_INFINITY,
    });
  });

  it('entre cajas que crecen con el acercamiento, como un hilo entre dos marcas', () => {
    // Un hilo de 2k a 6k contra un rótulo en [4k + 1, 4k + 3]: lo cruza en cuanto 6k > 4k + 1.
    const hilo: Caja = { izquierda: { anio: 2, desfase: 0 }, derecha: { anio: 6, desfase: 0 } };
    expect(conflicto(hilo, caja(4, 1, 3), 0)).toEqual({ desde: 0.5, hasta: Number.POSITIVE_INFINITY });
    // Contra un rótulo en [7k − 3, 7k + 3]: lo deja atrás cuando 7k − 3 ≥ 6k.
    expect(conflicto(hilo, caja(7, -3, 3), 0)).toEqual({ desde: 0, hasta: 3 });
  });
});

describe('la colocación de rótulos', () => {
  it('el primero se ve siempre y el segundo aparece cuando deja de chocar', () => {
    const colocados = colocarRotulos([rotulo('a', 0, 10), rotulo('b', 2, 10)], [], SIN_LIMITES, 0);
    expect(colocados).toEqual([
      { id: 'a', lado: 'derecha', desde: 0 },
      { id: 'b', lado: 'derecha', desde: 5 },
    ]);
  });

  it('el orden de la lista es la prioridad: el primero elige antes', () => {
    const colocados = colocarRotulos([rotulo('b', 2, 10), rotulo('a', 0, 10)], [], SIN_LIMITES, 0);
    expect(colocados).toEqual([
      { id: 'b', lado: 'derecha', desde: 0 },
      { id: 'a', lado: 'izquierda', desde: 0 },
    ]);
  });

  it('elige el lado que aparece antes', () => {
    // Detrás de b hay un muro a 10 unidades del año 2: a la derecha no cabe nunca.
    const muro = { carril: 'fila', caja: caja(2, 10, 20) };
    const colocados = colocarRotulos([rotulo('a', 0, 4), rotulo('b', 2, 12)], [muro], SIN_LIMITES, 0);
    expect(colocados[1]).toEqual({ id: 'b', lado: 'izquierda', desde: 9 });
  });

  it('los rótulos de carriles distintos no se estorban', () => {
    const colocados = colocarRotulos(
      [rotulo('a', 0, 10, 'arriba'), rotulo('b', 0, 10, 'abajo')],
      [],
      SIN_LIMITES,
      0,
    );
    expect(colocados.map(({ desde }) => desde)).toEqual([0, 0]);
  });

  it('los obstáculos solo estorban en su carril', () => {
    const marca = { carril: 'otra', caja: caja(0, 0, 50) };
    expect(colocarRotulos([rotulo('a', 0, 10)], [marca], SIN_LIMITES, 0)[0]?.desde).toBe(0);
  });

  it('respeta la holgura entre rótulos', () => {
    const colocados = colocarRotulos([rotulo('a', 0, 10), rotulo('b', 2, 10)], [], SIN_LIMITES, 2);
    expect(colocados[1]).toEqual({ id: 'b', lado: 'derecha', desde: 6 });
  });

  it('no deja que un rótulo se salga del dibujo', () => {
    const limites = { izquierda: { anio: 0, desfase: 0 }, derecha: { anio: 10, desfase: 0 } };
    // En el año 10, a la derecha no cabe nunca; a la izquierda, cuando 10k − 5 ≥ 0.
    expect(colocarRotulos([rotulo('z', 10, 4)], [], limites, 0)).toEqual([
      { id: 'z', lado: 'izquierda', desde: 0.5 },
    ]);
    // En el año 0, a la derecha cabe cuando 5 ≤ 10k.
    expect(colocarRotulos([rotulo('a', 0, 4)], [], limites, 0)).toEqual([
      { id: 'a', lado: 'derecha', desde: 0.5 },
    ]);
  });

  it('un rótulo que no cabe nunca recibe un acercamiento infinito y no estorba a nadie', () => {
    // Dos postes pegados a la marca de a le cierran los dos lados para siempre.
    const postes = [
      { carril: 'fila', caja: caja(0, 2, 3) },
      { carril: 'fila', caja: caja(0, -3, -2) },
    ];
    const colocados = colocarRotulos([rotulo('a', 0, 10), rotulo('c', 3, 1)], postes, SIN_LIMITES, 0);
    // Si a se viera, c tendría que esperar a 10/3; solo espera a dejar atrás el poste.
    expect(colocados).toEqual([
      { id: 'a', lado: 'derecha', desde: Number.POSITIVE_INFINITY },
      { id: 'c', lado: 'derecha', desde: 2 / 3 },
    ]);
  });

  it('un rótulo sin candidatos no se coloca nunca y no estorba a nadie', () => {
    expect(
      colocarRotulos([{ id: 'a', carril: 'fila', candidatos: [] }, rotulo('b', 0, 10)], [], SIN_LIMITES, 0),
    ).toEqual([
      { id: 'a', lado: null, desde: Number.POSITIVE_INFINITY },
      { id: 'b', lado: 'derecha', desde: 0 },
    ]);
  });

  it('a igualdad de acercamiento, se queda con el primer candidato', () => {
    expect(colocarRotulos([rotulo('a', 5, 10)], [], SIN_LIMITES, 0)[0]?.lado).toBe('derecha');
  });
});
