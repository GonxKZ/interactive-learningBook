import { describe, expect, it } from 'vitest';
import { probarAjuste } from './revisar-ajustes.ts';

const probados = (minimo: number, maximo: number, salto?: number): readonly number[] => {
  const avisos: string[] = [];
  const ajuste = {
    clase: 'numero' as const,
    id: 'cuantos',
    rotulo: 'Cuántos',
    minimo,
    maximo,
    ...(salto === undefined ? {} : { salto }),
    leer: (cuantos: number) => cuantos,
    poner: (_: number, cuantos: number) => cuantos,
  };
  const valores = probarAjuste(ajuste, minimo, (aviso) => avisos.push(aviso));
  expect(avisos).toEqual([]);
  return valores.map(({ configuracion }) => configuracion);
};

describe('los valores que se prueban de un ajuste numérico', () => {
  it('son todos si son pocos', () => {
    expect(probados(1, 8)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(probados(0, 32)).toHaveLength(33);
    expect(probados(5, 5)).toEqual([5]);
  });

  it('van de salto en salto, sin pasarse del máximo', () => {
    expect(probados(4, 30, 8)).toEqual([4, 12, 20, 28]);
  });

  it('son treinta y tres, repartidos de punta a punta, si hay más', () => {
    const valores = probados(0, 1000, 10);
    expect(new Set(valores).size).toBe(33);
    expect([valores.at(0), valores.at(-1)]).toEqual([0, 1000]);
    expect(valores.every((valor) => valor % 10 === 0)).toBe(true);
  });
});
