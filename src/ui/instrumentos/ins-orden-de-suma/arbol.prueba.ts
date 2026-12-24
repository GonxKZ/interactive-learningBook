import { describe, expect, it } from 'vitest';
import type { Estado } from '#dominio/instrumentos/ins-orden-de-suma/lectura.ts';
import { motor } from '#dominio/instrumentos/ins-orden-de-suma/motor.ts';
import { arbolDe, plantasDe } from './arbol.ts';

const CUATRO = '1; 2; 3; 4';
function tras(pasos: number, manera: Estado['manera'], numeros = CUATRO): Estado {
  let estado = motor.iniciar({ numeros, manera, cifras: 3 });
  for (let dado = 0; dado < pasos; dado += 1) estado = motor.reducir(estado, { tipo: 'avanzar' }).estado;
  return estado;
}
const sitios = (estado: Estado): readonly (readonly [string, number, number])[] =>
  arbolDe(estado, String).nodos.map(({ id, x, y }) => [id, x, y] as const);

describe('el árbol', () => {
  it('en fila sube una planta con cada suma', () => {
    expect(plantasDe(tras(0, 'adelante'))).toBe(3);
    expect(sitios(tras(3, 'adelante'))).toEqual([
      ['numero-1', 0.125, 0],
      ['numero-2', 0.375, 0],
      ['numero-3', 0.625, 0],
      ['numero-4', 0.875, 0],
      ['suma-1', 0.25, 1 / 3],
      ['suma-2', 0.4375, 2 / 3],
      ['suma-3', 0.65625, 1],
    ]);
  });
  it('por parejas son dos plantas, y el resultado queda en el centro', () => {
    expect(plantasDe(tras(0, 'parejas'))).toBe(2);
    expect(sitios(tras(3, 'parejas')).at(-1)).toEqual(['suma-3', 0.5, 1]);
  });
  it('las plantas no cambian mientras se suma', () => {
    for (const manera of ['adelante', 'atras', 'pequenos-primero', 'parejas'] as const) {
      const plantas = [0, 1, 2, 3].map((pasos) => plantasDe(tras(pasos, manera)));
      expect(new Set(plantas).size).toBe(1);
    }
  });
  it('cada suma está unida a los dos números que junta', () => {
    const { ramas, nodos } = arbolDe(tras(2, 'adelante'), String);
    expect(ramas.map(({ clave }) => clave)).toEqual([
      'numero-1-suma-1',
      'numero-2-suma-1',
      'suma-1-suma-2',
      'numero-3-suma-2',
    ]);
    expect(nodos.filter(({ suelto }) => suelto).map(({ id }) => id)).toEqual(['numero-4', 'suma-2']);
  });
  it('señala las sumas que se han redondeado', () => {
    const { nodos } = arbolDe(tras(1, 'adelante', '100; 0,4'), (valor) => `[${valor}]`);
    expect(nodos.map(({ redondeado, valor }) => [redondeado, valor])).toEqual([
      [false, '[100/1]'],
      [false, '[2/5]'],
      [true, '[100/1]'],
    ]);
  });
  it('con más de cinco números, uno de cada dos baja un escalón', () => {
    const escalones = (numeros: string, pasos = 0) =>
      arbolDe(tras(pasos, 'adelante', numeros), String).nodos.map(({ escalon }) => escalon);
    expect(escalones('1; 2; 3; 4; 5')).toEqual([0, 0, 0, 0, 0]);
    expect(escalones('1; 2; 3; 4; 5; 6')).toEqual([0, 1, 0, 1, 0, 1]);
    expect(escalones('1; 2; 3; 4; 5; 6', 2)).toEqual([0, 1, 0, 1, 0, 1, 0, 0]);
  });
  it('una lista vacía no tiene árbol', () => {
    expect(arbolDe(tras(0, 'adelante', 'patata'), String)).toEqual({ nodos: [], ramas: [] });
    expect(plantasDe(tras(0, 'adelante', 'patata'))).toBe(1);
  });
});
