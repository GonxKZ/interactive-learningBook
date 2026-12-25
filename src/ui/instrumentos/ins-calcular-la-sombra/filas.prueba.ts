import { describe, expect, it } from 'vitest';
import { mesaDeLaSombra } from '#dominio/instrumentos/ins-calcular-la-sombra/instrumento.ts';
import type { Acceso, Montaje } from '#dominio/instrumentos/ins-calcular-la-sombra/sombra.ts';
import {
  DESDE_COMO_MUCHO,
  bloquesPara,
  bytesDe,
  casillasDe,
  filasDe,
  loQueSeVe,
  primeroQueToca,
  sinPlegar,
  sitioPara,
  sombrasDeFila,
  ultimoQueToca,
} from './filas.ts';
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

describe('los bloques que se piden', () => {
  it('son tres, o los que hagan falta para que el acceso caiga en lo que se dibuja', () => {
    expect(bloquesPara(24, 24)).toBe(3);
    expect(bloquesPara(24, 137)).toBe(4);
    expect(bloquesPara(24, DESDE_COMO_MUCHO)).toBe(5);
  });

  it('con los más grandes, el acceso más lejano ya cae en el segundo', () => {
    const { tramos } = loQueSeVe(
      con(128, { bloques: bloquesPara(128, DESDE_COMO_MUCHO) }),
      en(DESDE_COMO_MUCHO, 1),
    );
    expect(tramos.map(({ id }) => id)).toContain('bloque-b');
  });
});

describe('las filas que se ven', () => {
  it('con un bloque de 13 bytes, los dos grupos del bloque y lo que tienen a los lados', () => {
    const visto = loQueSeVe(con(13), en(12, 4));
    expect(escritas(visto)).toEqual([
      'zona-roja-1 -2…-1',
      'bloque-a 0',
      'bloque-a 1',
      'zona-roja-2 2…3',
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
      'zona-roja-2 13…21',
      'bloque-b 22',
      'bloque-b 23…34',
    ]);
    expect(visto.tramos.map(({ salta }) => salta)).toEqual([true, false, false]);
    expect(visto.sigue).toBe(true);
  });

  it('si entre el bloque y el acceso hay otros, se saltan, y se ve de dónde viene el que lo recibe', () => {
    const { tramos } = loQueSeVe(con(24, { bloques: 5 }), en(200, 1));
    expect(tramos.map(({ id, salta }) => `${salta ? '… ' : ''}${id}`)).toEqual([
      '… bloque-a',
      '… zona-roja-5',
      'bloque-e',
    ]);
  });

  it('un grupo que está solo entre otros se pliega si con él habría demasiadas filas altas', () => {
    const visto = loQueSeVe(con(32, { bloques: 3 }), en(62, 4));
    expect(escritas(visto)).toEqual([
      'bloque-a 0…2',
      'bloque-a 3',
      'bloque-b 6…6',
      'bloque-b 7',
      'bloque-b 8',
      'bloque-b 9…9',
    ]);
  });

  it('en cada escena del libro salen las que tiene que haber, también en su otra historia', () => {
    for (const { id, configuracion, comparar } of mesaDeLaSombra.escenarios) {
      for (const cual of [configuracion, ...(comparar === undefined ? [] : [comparar.configuracion])]) {
        const { montaje, acceso } = { ...configuracion, ...cual };
        const visto = loQueSeVe(montaje, acceso);
        const { filas, sueltas } = sitioPara(montaje);
        expect(filasDe(visto).length, id).toBe(filas);
        expect(sinPlegar(visto), id).toBeLessThanOrEqual(sueltas);
      }
    }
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

describe('los bytes de una fila', () => {
  it('son los de su bloque: en el último grupo no cuentan los que ya son zona roja', () => {
    const montaje = con(100);
    expect(bytesDe(montaje, { granos: [0, 1], plegada: true }, 0)).toBe(16);
    expect(bytesDe(montaje, { granos: [11, 12], plegada: true }, 0)).toBe(12);
    expect(bytesDe(montaje, { granos: [13, 14, 15], plegada: true }, null)).toBe(24);
  });
});

describe('la sombra de una fila plegada', () => {
  it('es un valor si todos son iguales, y dos si el último no llega a ocho', () => {
    expect(sombrasDeFila(con(13), { granos: [-2, -1], plegada: true })).toEqual([0xfa]);
    expect(sombrasDeFila(con(13), { granos: [4, 5], plegada: true })).toEqual([0, 5]);
  });
});
