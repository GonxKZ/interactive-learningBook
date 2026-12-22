import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-tres-modelos-de-coste/lamina.ts';
import {
  contar,
  INICIAL,
  montaje,
  numeroEn,
  NUMEROS,
} from '#contenido/laminas/lam-tres-modelos-de-coste/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-tres-modelos-de-coste/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const TODOS: readonly Estado[] = (['seguidos', 'a-saltos'] as const).flatMap((orden) =>
  Array.from({ length: NUMEROS + 1 }, (_, sumados) => ({ sumados, orden })),
);

const solido = (estado: Estado, id: string): Solido | undefined =>
  montaje(estado).solidos.find((uno) => uno.id === id);

describe('las tres cuentas', () => {
  it('uno detrás de otro son 16 sumas, 64 sumas de celdas y 4 viajes', () => {
    expect(contar({ sumados: 16, orden: 'seguidos' })).toMatchObject({
      sumas: 16,
      sumasDeCeldas: 64,
      viajes: 4,
    });
  });

  it('a saltos solo cambia la de los viajes, que pasa a 16', () => {
    expect(contar({ sumados: 16, orden: 'a-saltos' })).toMatchObject({
      sumas: 16,
      sumasDeCeldas: 64,
      viajes: 16,
    });
  });

  it('los dos órdenes pasan una vez por cada número', () => {
    for (const orden of ['seguidos', 'a-saltos'] as const) {
      const pedidos = Array.from({ length: NUMEROS }, (_, lugar) => numeroEn(lugar, orden));
      expect(new Set(pedidos).size).toBe(NUMEROS);
    }
    expect(Array.from({ length: 6 }, (_, lugar) => numeroEn(lugar, 'a-saltos'))).toEqual([0, 4, 8, 12, 1, 5]);
  });

  it('las cifras de la ficha son las que salen al contar', () => {
    const cifras = (id: string): readonly string[] =>
      lamina.piezas.find((pieza) => pieza.id === id)?.cifras?.map(({ valor }) => valor) ?? [];
    expect(cifras('ram/cuenta')).toEqual(['16']);
    expect(cifras('palabra/cuenta')).toEqual(['64']);
    expect(cifras('externa/cuenta')).toEqual(['4', '16']);
  });
});

describe('el montaje', () => {
  it('tiene al menos un sólido de cada pieza de la lámina y ninguno de otra', () => {
    const montadas = montaje(INICIAL).solidos.flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza]));
    expect(new Set(montadas)).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
  });

  it('no repite nombres en ningún estado', () => {
    for (const estado of TODOS) {
      const nombres = montaje(estado).solidos.map(({ id }) => id);
      expect(new Set(nombres).size).toBe(nombres.length);
    }
  });

  it('la copia de un bloque espera encima de su original y viaja cuando hace falta', () => {
    const espera = solido({ sumados: 4, orden: 'seguidos' }, 'copia-1');
    const traida = solido({ sumados: 5, orden: 'seguidos' }, 'copia-1');
    expect(espera?.en[2]).toBe(solido(INICIAL, 'bloque-1')?.en[2]);
    expect(traida?.en[2]).toBeGreaterThan(espera?.en[2] ?? 0);
  });

  it('enciende el camino solo cuando hay viaje', () => {
    expect(solido({ sumados: 5, orden: 'seguidos' }, 'externa-viaje')?.luz).toBe(1);
    expect(solido({ sumados: 6, orden: 'seguidos' }, 'externa-viaje')?.luz).toBe(0);
  });

  it('cada pila tiene una ficha por cosa contada', () => {
    const fichas = (id: string): number | undefined =>
      solido({ sumados: 16, orden: 'a-saltos' }, id)?.copias?.cuantas[1];
    expect([fichas('pila-ram'), fichas('pila-palabra'), fichas('pila-externa')]).toEqual([16, 64, 16]);
  });
});
