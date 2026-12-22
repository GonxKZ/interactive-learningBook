import { describe, expect, it } from 'vitest';
import { ponerEnFila } from './historia.ts';
import { iniciar } from './maquina.ts';
import type { Anotada, Estado, Estructura, Operacion } from './tipos.ts';

const SACAR: Operacion = { tipo: 'sacar' };
const LEER: Operacion = { tipo: 'leer' };
const meter = (valor: number): Operacion => ({ tipo: 'meter', valor });
const publicar = (valor: number): Operacion => ({ tipo: 'publicar', valor });

/** Una operación con lo que devolvió y cuántas de cada hilo habían acabado cuando empezó. */
type Hecha = readonly [
  operacion: Operacion,
  resultado: number | null | undefined,
  despuesDe: readonly number[],
];

/** Una historia escrita a mano, sin pasar por la máquina: así se puede poner una imposible. */
function historia(
  estructura: Estructura,
  inicial: readonly number[],
  hilos: readonly (readonly Hecha[])[],
): Estado {
  const estado = iniciar({
    estructura,
    recuperacion: 'nunca',
    hilos: hilos.map((suyas) => suyas.map(([operacion]) => operacion)),
    inicial,
    turnos: [],
  });
  return {
    ...estado,
    marcha: estado.marcha.map((hilo, orden) => {
      const suyas = hilos[orden] ?? [];
      return {
        ...hilo,
        acabadas: suyas.filter(([, resultado]) => resultado !== undefined).length,
        historia: suyas.map(([, resultado, despuesDe]): Anotada => ({ resultado, despuesDe })),
      };
    }),
  };
}

/** La fila, en corto: «2.1» es la primera operación del hilo 2. */
const fila = (estado: Estado): string | null =>
  ponerEnFila(estado)
    ?.map(({ hilo, numero }) => `${hilo}.${numero}`)
    .join(' ') ?? null;

describe('una historia que se explica', () => {
  it('sin operaciones, la fila está vacía', () => {
    expect(fila(historia('pila', [1], [[], []]))).toBe('');
  });

  it('dice quién hizo cada cosa y qué devolvió', () => {
    expect(ponerEnFila(historia('pila', [1], [[[SACAR, 1, [0]]]]))).toEqual([
      { hilo: 1, numero: 1, operacion: SACAR, resultado: 1 },
    ]);
  });

  it('dos operaciones que coinciden pueden ir en cualquier orden', () => {
    // El hilo 1 saca lo que mete el 2, así que el 2 va delante.
    expect(fila(historia('pila', [], [[[SACAR, 5, [0, 0]]], [[meter(5), null, [0, 0]]]]))).toBe('2.1 1.1');
    expect(fila(historia('pila', [], [[[SACAR, null, [0, 0]]], [[meter(5), null, [0, 0]]]]))).toBe('1.1 2.1');
  });

  it('una pila devuelve lo último y una cola, lo primero', () => {
    const una = (estructura: Estructura, sale: number): string | null =>
      fila(
        historia(
          estructura,
          [1],
          [
            [
              [meter(2), null, [0]],
              [SACAR, sale, [1]],
            ],
          ],
        ),
      );
    expect([una('pila', 2), una('pila', 1), una('cola', 1), una('cola', 2)]).toEqual([
      '1.1 1.2',
      null,
      '1.1 1.2',
      null,
    ]);
  });

  it('quien lee ve lo último que se ha publicado', () => {
    const dos = (visto: number): string | null =>
      fila(historia('publicado', [1], [[[publicar(2), null, [0, 0]]], [[LEER, visto, [1, 0]]]]));
    expect([dos(2), dos(1), dos(3)]).toEqual(['1.1 2.1', null, null]);
  });

  it('leer no quita nada', () => {
    expect(
      fila(
        historia(
          'publicado',
          [1],
          [
            [
              [LEER, 1, [0]],
              [LEER, 1, [1]],
            ],
          ],
        ),
      ),
    ).toBe('1.1 1.2');
  });
});

describe('una historia imposible', () => {
  it('dos hilos sacan el mismo valor', () => {
    expect(fila(historia('pila', [1, 2], [[[SACAR, 1, [0, 0]]], [[SACAR, 1, [0, 0]]]]))).toBeNull();
  });

  it('sale vacía después de haber metido algo', () => {
    expect(fila(historia('cola', [], [[[meter(3), null, [0, 0]]], [[SACAR, null, [1, 0]]]]))).toBeNull();
  });
});

describe('una operación a medias', () => {
  it('puede haber hecho ya su efecto', () => {
    expect(fila(historia('pila', [], [[[meter(5), undefined, [0, 0]]], [[SACAR, 5, [0, 0]]]]))).toBe(
      '1.1 2.1',
    );
  });

  it('o no haberlo hecho todavía', () => {
    expect(fila(historia('pila', [], [[[meter(5), undefined, [0, 0]]], [[SACAR, null, [0, 0]]]]))).toBe(
      '2.1',
    );
  });
});
