import { expect, test } from 'vitest';
import { mesaDelTelar } from '#dominio/instrumentos/ins-busqueda-hacia-atras/instrumento.ts';
import { hilo, miradas, numeradas, saltosDe } from './telar.ts';

const { motor } = mesaDelTelar;

test('cada letra lleva su número entre las iguales', () => {
  expect(numeradas(['a', 't', 't', 'p', '$', 'a', 'a']).map(({ letra, cual }) => `${letra}${cual}`)).toEqual([
    ...['a1', 't1', 't2', 'p1', '$1', 'a2', 'a3'],
  ]);
});

test('en el primer paso saltan todas las aes, de donde estén en L a su grupo en F', () => {
  const inicio = motor.iniciar({ texto: 'patata', patron: 'pata' });
  const { sucesos, estado } = motor.reducir(inicio, { tipo: 'leer' });
  expect(saltosDe(sucesos)).toEqual([
    { de: 0, a: 1 },
    { de: 5, a: 2 },
    { de: 6, a: 3 },
  ]);
  expect(miradas(inicio)).toEqual([0, 7]);
  expect(miradas(estado)).toEqual([1, 4]);
  expect(miradas(null)).toBeNull();
  expect(miradas({ ...estado, desde: 2, hasta: 2 })).toBeNull();
});

test('el hilo va de derecha a izquierda y llega en horizontal', () => {
  expect(hilo({ de: 0, a: 1 })).toBe('M1 0.5C0.5 0.5 0.5 1.5 0 1.5');
});
