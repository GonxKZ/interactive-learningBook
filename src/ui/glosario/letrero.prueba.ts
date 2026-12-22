import { describe, expect, it } from 'vitest';
import { alQuitar, letraDe, medirNombre } from './letrero.ts';

describe('las letras del muro', () => {
  it('un nombre de varias palabras se parte por donde mejor queda', () => {
    expect(medirNombre('entrada y salida mapeada en memoria')).toBe(medirNombre('mapeada-en-memoria'));
    expect(medirNombre('TLB')).toBe(46);
  });

  it('en la piedra más estrecha que puede tocarle, el nombre cabe', () => {
    for (const nombre of ['interrupción', 'núcleo del sistema operativo', 'manejador de interrupción', 'TLB'])
      expect(letraDe(nombre, medirNombre(nombre)), nombre).toBeGreaterThanOrEqual(12);
  });

  it('con sitio crece, pero no más que la piedra', () => {
    expect(letraDe('objeto', 145)).toBe(19);
    expect(letraDe('entrada y salida mapeada en memoria', 145)).toBe(13.3);
    expect(letraDe('copia en escritura', 400)).toBe(19);
  });

  it('dice cuántas se quedan sin entender', () => {
    expect(alQuitar('objeto', 35, 311)).toBe(
      'Sin «objeto» no se entienden otras 35 de las 311 palabras del libro.',
    );
    expect(alQuitar('TLB', 1, 311)).toBe('Sin «TLB» no se entiende otra de las 311 palabras del libro.');
    expect(alQuitar('señal', 0, 311)).toBe('Ninguna otra palabra del libro descansa en «señal».');
  });
});
