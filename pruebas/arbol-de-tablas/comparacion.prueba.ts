import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loQueDiceElArbol } from './casos.ts';

const leido: unknown = JSON.parse(readFileSync(new URL('./evidencias/linux.json', import.meta.url), 'utf8'));

function respuestasGuardadas(): readonly number[] {
  if (typeof leido !== 'object' || leido === null || !('respuestas' in leido)) return [];
  return typeof leido.respuestas === 'string' ? leido.respuestas.split(' ').map(Number) : [];
}

describe('las tablas que gastó Linux', () => {
  it('son las que cuenta el árbol, caso por caso', () => {
    const respuestas = respuestasGuardadas();
    expect(respuestas).toHaveLength(2000);
    const distintos = respuestas.flatMap((linux, i) => {
      const arbol = loQueDiceElArbol(i + 1);
      return arbol === linux ? [] : [{ semilla: i + 1, arbol, linux }];
    });
    expect(distintos).toEqual([]);
  });
});
