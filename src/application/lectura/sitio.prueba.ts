import { describe, expect, it } from 'vitest';
import { escribirSitio, leerSitio } from './sitio.ts';

describe('un sitio del capítulo en la dirección', () => {
  it('donde empieza un bloque, y a mitad de él', () => {
    expect(escribirSitio({ bloque: 28, letra: 0 })).toBe('p28');
    expect(escribirSitio({ bloque: 28, letra: 412 })).toBe('p28-412');
    expect(leerSitio('p28')).toEqual({ bloque: 28, letra: 0 });
    expect(leerSitio('p28-412')).toEqual({ bloque: 28, letra: 412 });
  });

  it.each([
    '',
    'p',
    'p0',
    'p03',
    'p-4',
    'p28-',
    'p28-4a',
    'xp28',
    'p28x',
    'procesos',
    'p12345678',
    'p1-12345678',
  ])('«%s» no lo es', (escrito) => {
    expect(leerSitio(escrito)).toBeNull();
  });
});
