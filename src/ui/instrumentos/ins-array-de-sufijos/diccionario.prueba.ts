import { describe, expect, it } from 'vitest';
import { mesaDeLosFinales } from '#dominio/instrumentos/ins-array-de-sufijos/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-array-de-sufijos/motor.ts';
import { arco, laUltima, lecturas, queLetra, zonasDe } from './diccionario.ts';

const { motor } = mesaDeLosFinales;

function tras(pasos: number, texto = 'abracadabra', patron = 'bra'): Estado {
  let estado = motor.iniciar({ texto, patron });
  for (let veces = 0; veces < pasos; veces++) ({ estado } = motor.reducir(estado, { tipo: 'mirar' }));
  return estado;
}

describe('las zonas de la lista', () => {
  it('al empezar está todo por mirar', () => {
    expect(zonasDe(tras(0))).toEqual([{ como: 'pendiente', desde: 0, hasta: 11 }]);
  });

  it('se van cerrando por arriba y por abajo, y siempre cubren las once filas', () => {
    expect(zonasDe(tras(1)).map(({ como }) => como)).toEqual(['pendiente', 'dentro', 'pendiente']);
    expect(zonasDe(tras(4))).toEqual([
      { como: 'antes', desde: 0, hasta: 5 },
      { como: 'dentro', desde: 5, hasta: 6 },
      { como: 'pendiente', desde: 6, hasta: 8 },
      { como: 'despues', desde: 8, hasta: 11 },
    ]);
    expect(zonasDe(tras(6))).toEqual([
      { como: 'antes', desde: 0, hasta: 5 },
      { como: 'dentro', desde: 5, hasta: 7 },
      { como: 'despues', desde: 7, hasta: 11 },
    ]);
  });
});

describe('lo que se acaba de comparar', () => {
  it('nada, antes de empezar', () => {
    expect(laUltima(tras(0))).toBeNull();
  });

  it('las tres letras, si empieza por el patrón', () => {
    expect(laUltima(tras(1))).toEqual({ fila: 5, sitio: 8, iguales: 3, decide: false });
  });

  it('solo la primera, si ya es distinta', () => {
    expect(laUltima(tras(2))).toEqual({ fila: 2, sitio: 0, iguales: 0, decide: true });
  });

  it('si el final se acaba antes, no hay letra que decida', () => {
    expect(laUltima(tras(1, 'a', 'ab'))).toEqual({ fila: 0, sitio: 0, iguales: 1, decide: false });
  });

  it('cada letra sabe si coincidió', () => {
    const comparada = { fila: 0, sitio: 0, iguales: 2, decide: true };
    expect([-1, 0, 1, 2, 3].map((lejos) => queLetra(comparada, lejos))).toEqual([
      ...[undefined, 'igual', 'igual', 'distinta', undefined],
    ]);
    expect(queLetra({ ...comparada, decide: false }, 2)).toBeUndefined();
  });
});

describe('los saltos por el texto', () => {
  it('van donde se ha leído, en orden', () => {
    expect(lecturas(tras(6))).toEqual([8, 0, 5, 6, 4, 1]);
  });

  it('cuanto más lejos, más alto, y el más largo cabe', () => {
    expect(arco(0, 2, 11)).toBe('M0.5 1C0.5 0.75 2.5 0.75 2.5 1');
    // Lo más alto de una curva así está a tres cuartos de lo que tiran sus manejadores.
    const [, y = 0] = (arco(0, 10, 11).match(/C[\d.]+ (-?[\d.]+)/u) ?? []).map(Number);
    expect(1 - 0.75 * (1 - y)).toBeGreaterThan(0);
  });
});
