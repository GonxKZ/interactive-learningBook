import { describe, expect, it } from 'vitest';
import { distanciaAlPrincipio, distanciaHasta } from './distancia.ts';

describe('distancia entre dos palabras', () => {
  it.each([
    ['lamport', 'lamport', 0],
    ['lamport', 'lamprot', 1],
    ['tlb', 'tbl', 1],
    ['virtual', 'virtaul', 1],
    ['cache', 'cahe', 1],
    ['cache', 'caches', 1],
    ['cache', 'cachr', 1],
    ['futex', 'futexes', 2],
    ['', 'abc', 3],
    ['abc', '', 3],
  ])('de «%s» a «%s» hay %i', (una, otra, distancia) => {
    expect(distanciaHasta(una, otra, 3)).toBe(distancia);
  });

  it('más allá del tope solo dice que se ha pasado', () => {
    expect(distanciaHasta('kitten', 'sitting', 2)).toBe(3);
    expect(distanciaHasta('memoria', 'semaforo', 1)).toBe(2);
    expect(distanciaHasta('a', 'abcdef', 2)).toBe(3);
  });

  it('dos letras cambiadas de sitio cuentan como una errata, no como dos', () => {
    expect(distanciaHasta('ab', 'ba', 1)).toBe(1);
    expect(distanciaHasta('paxos', 'pxaos', 1)).toBe(1);
  });

  it('repetir la primera letra es una errata, no un cambio de sitio', () => {
    expect(distanciaHasta('a', 'aa', 2)).toBe(1);
    expect(distanciaHasta('aa', 'a', 2)).toBe(1);
    expect(distanciaHasta('ab', 'bb', 2)).toBe(1);
  });
});

describe('distancia al principio de una palabra', () => {
  it.each([
    ['lampor', 'lamport', 0],
    ['lamo', 'lamport', 1],
    ['virtaul', 'virtualizacion', 1],
    ['cahc', 'cache', 1],
    ['memroia', 'memoria', 1],
    ['', 'lo que sea', 0],
  ])('«%s» está a %i del principio de «%s»', (escrito, palabra, distancia) => {
    expect(distanciaAlPrincipio(escrito, palabra, 2)).toBe(distancia);
  });

  it('una palabra más corta que lo escrito se compara entera', () => {
    expect(distanciaAlPrincipio('lamports', 'lamport', 2)).toBe(1);
    expect(distanciaAlPrincipio('xyzw', 'ab', 1)).toBe(2);
  });
});
