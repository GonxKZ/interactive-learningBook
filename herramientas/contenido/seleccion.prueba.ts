import { describe, expect, it } from 'vitest';
import { seleccionar } from './seleccion.ts';

const CANDIDATOS = [
  { id: 'cache', volumen: 1 },
  { id: 'jerarquia-de-caches', volumen: 1 },
  { id: 'ambito-y-vida', volumen: 2 },
  { id: 'tlb', volumen: 2 },
];

const elegidos = (...filtros: readonly string[]): readonly string[] | string => {
  const seleccion = seleccionar(filtros, CANDIDATOS);
  return 'elegidos' in seleccion ? [...seleccion.elegidos] : `${seleccion.desconocido}: ${seleccion.consejo}`;
};

describe('seleccionar', () => {
  it('un capítulo por su nombre, por su archivo o por la ruta que da la terminal', () => {
    expect(elegidos('ambito-y-vida')).toEqual(['ambito-y-vida']);
    expect(elegidos('contenido/v2/ambito-y-vida.mdx')).toEqual(['ambito-y-vida']);
    expect(elegidos('./ambito-y-vida.mdx')).toEqual(['ambito-y-vida']);
  });

  it('el nombre exacto gana a los que lo llevan dentro', () => {
    expect(elegidos('cache')).toEqual(['cache']);
    expect(elegidos('caches')).toEqual(['jerarquia-de-caches']);
    expect(elegidos('ca')).toEqual(['cache', 'jerarquia-de-caches']);
  });

  it('un volumen entero, y varios filtros a la vez', () => {
    expect(elegidos('v2')).toEqual(['ambito-y-vida', 'tlb']);
    expect(elegidos('V2', 'cache')).toEqual(['ambito-y-vida', 'tlb', 'cache']);
  });

  it('de lo que no existe se dice qué se parece o cómo se pide', () => {
    expect(elegidos('ambito-i-vida')).toBe('ambito-i-vida: Quizá querías escribir «ambito-y-vida»');
    const comoSePide = 'Escribe el nombre de un capítulo, su archivo o un volumen, como «v2»';
    expect(elegidos('cache', 'punteros')).toBe(`punteros: ${comoSePide}`);
    expect(elegidos('v9')).toBe(`v9: ${comoSePide}`);
    expect(elegidos('')).toBe(`: ${comoSePide}`);
  });
});
