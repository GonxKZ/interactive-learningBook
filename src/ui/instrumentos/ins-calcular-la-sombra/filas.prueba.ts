import { describe, expect, it } from 'vitest';
import type { Acceso, Montaje } from '#dominio/instrumentos/ins-calcular-la-sombra/sombra.ts';
import { casillasDe, loQueSeVe, primeroQueToca, sombrasDeFila, ultimoQueToca } from './filas.ts';
import type { Visto } from './filas.ts';

const con = (bytes: number, resto: Partial<Montaje> = {}): Montaje => ({
  bytes,
  bloques: 2,
  vida: 'vivo',
  ...resto,
});
const en = (desde: number, tamano: Acceso['tamano']): Acceso => ({ desde, tamano });

/** Una línea por fila, con lo que hay en ella: `bloque-a 0` o, si va plegada, `bloque-a 0…11`. */
const escritas = ({ tramos }: Visto): readonly string[] =>
  tramos.flatMap(({ id, filas }) =>
    filas.map(({ granos, plegada }) => `${id} ${plegada ? `${granos[0]}…${granos.at(-1)}` : granos[0]}`),
  );

describe('las filas que se ven', () => {
  it('con un bloque de 13 bytes, los dos grupos del bloque y lo que tienen a los lados', () => {
    const visto = loQueSeVe(con(13), en(12, 4));
    expect(escritas(visto)).toEqual([
      'zona-roja-1 -2…-1',
      'bloque-a 0',
      'bloque-a 1',
      'zona-roja-2 2',
      'zona-roja-2 3',
      'bloque-b 4…5',
    ]);
    expect(visto.tramos.some(({ salta }) => salta)).toBe(false);
    expect(visto.sigue).toBe(true);
  });

  it('con un índice que se pasa mucho, el final del bloque y adonde ha ido a parar', () => {
    const visto = loQueSeVe(con(100), en(176, 1));
    expect(escritas(visto)).toEqual([
      'bloque-a 0…11',
      'bloque-a 12',
      'zona-roja-2 13…20',
      'zona-roja-2 21',
      'bloque-b 22',
      'bloque-b 23',
      'bloque-b 24…34',
    ]);
    expect(visto.tramos.map(({ salta }) => salta)).toEqual([true, false, false]);
    expect(visto.sigue).toBe(true);
  });

  it('si entre el bloque y el acceso hay otros, se saltan', () => {
    const { tramos } = loQueSeVe(con(128, { bloques: 3 }), en(400, 1));
    expect(tramos.map(({ id, salta }) => `${salta ? '… ' : ''}${id}`)).toEqual(['… bloque-a', '… bloque-c']);
  });

  it('un acceso torcido toca dos grupos, y se ven los dos', () => {
    const acceso = en(6, 4);
    expect([primeroQueToca(acceso), ultimoQueToca(acceso)]).toEqual([0, 1]);
    expect(escritas(loQueSeVe(con(8), acceso))).toEqual(
      expect.arrayContaining(['bloque-a 0', 'zona-roja-2 1']),
    );
  });
});

describe('los ocho bytes de un grupo', () => {
  it('dicen de quién es cada uno y cuáles se tocan', () => {
    const casillas = casillasDe(con(13), en(12, 4), 1);
    expect(casillas.map(({ bloque }) => bloque)).toEqual([0, 0, 0, 0, 0, null, null, null]);
    expect(casillas.map(({ tocada }) => tocada)).toEqual([
      false,
      false,
      false,
      false,
      true,
      true,
      true,
      true,
    ]);
    expect(casillas.map(({ posicion }) => posicion)).toEqual([8, 9, 10, 11, 12, 13, 14, 15]);
  });
});

describe('la sombra de una fila plegada', () => {
  it('es un valor si todos son iguales, y dos si el último no llega a ocho', () => {
    expect(sombrasDeFila(con(13), { granos: [-2, -1], plegada: true })).toEqual([0xfa]);
    expect(sombrasDeFila(con(13), { granos: [4, 5], plegada: true })).toEqual([0, 5]);
  });
});
