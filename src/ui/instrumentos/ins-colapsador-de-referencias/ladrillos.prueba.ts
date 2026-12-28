import { describe, expect, it } from 'vitest';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-colapsador-de-referencias/estado.ts';
import { enLaEntrega, enElParametro } from './ladrillos.ts';

const AZUL: Configuracion = { argumento: 'azul', parametro: 'T&&', entrega: 'forward' };
const tras = (configuracion: Configuracion, hechas: number): Estado => ({ ...configuracion, hechas });

describe('los ladrillos del parámetro', () => {
  it('antes de saber qué es `T` solo está lo que pone el parámetro', () => {
    expect(enElParametro(tras(AZUL, 2))).toEqual({ base: 'T', deT: 0, delMolde: 2, quedan: null });
  });

  it('al poner `T` hay dos pilas, y al juntarlas queda la más baja', () => {
    expect(enElParametro(tras(AZUL, 3))).toEqual({ base: 'Maleta', deT: 1, delMolde: 2, quedan: null });
    expect(enElParametro(tras(AZUL, 4))).toEqual({ base: 'Maleta', deT: 1, delMolde: 2, quedan: 1 });
  });

  it('con una sola pila no hay nada que juntar', () => {
    expect(enElParametro(tras({ ...AZUL, argumento: 'temporal' }, 3))).toEqual({
      base: 'Maleta',
      deT: 0,
      delMolde: 2,
      quedan: 2,
    });
    expect(enElParametro(tras({ ...AZUL, parametro: 'T' }, 3))).toEqual({
      base: 'Maleta',
      deT: 0,
      delMolde: 0,
      quedan: 0,
    });
  });

  it('el `const` va en la base, venga de donde venga', () => {
    expect(enElParametro(tras({ ...AZUL, argumento: 'fija' }, 3)).base).toBe('Maleta const');
    expect(enElParametro(tras({ ...AZUL, parametro: 'T const&' }, 0)).base).toBe('T const');
    expect(enElParametro(tras({ ...AZUL, parametro: 'T const&' }, 3)).base).toBe('Maleta const');
  });
});

describe('los ladrillos de lo que se entrega', () => {
  it('`std::forward` pone sus dos, y hay que volver a juntar', () => {
    expect(enLaEntrega(tras(AZUL, 5))).toBeNull();
    expect(enLaEntrega(tras(AZUL, 6))).toEqual({ base: 'Maleta', deT: 1, delMolde: 2, quedan: null });
    expect(enLaEntrega(tras(AZUL, 7))).toEqual({ base: 'Maleta', deT: 1, delMolde: 2, quedan: 1 });
  });

  it('por su nombre no hay ninguno, y con `std::move` hay dos', () => {
    expect(enLaEntrega(tras({ ...AZUL, entrega: 'nombre' }, 6))).toBeNull();
    expect(enLaEntrega(tras({ ...AZUL, entrega: 'move' }, 6))).toEqual({
      base: 'Maleta',
      deT: 0,
      delMolde: 2,
      quedan: 2,
    });
  });
});
