import { describe, expect, it } from 'vitest';
import { frases, palabras } from './frases.ts';

const textos = (texto: string): string[] => frases(texto).map(({ inicio, fin }) => texto.slice(inicio, fin));
const lasPalabras = (texto: string): string[] =>
  palabras(texto).map(({ inicio, fin }) => texto.slice(inicio, fin));

describe('frases', () => {
  it('corta tras un punto seguido de mayúscula', () => {
    expect(textos('Uno dos. Tres cuatro.')).toEqual(['Uno dos.', 'Tres cuatro.']);
  });

  it('corta tras las interrogaciones, las exclamaciones y los puntos suspensivos', () => {
    expect(textos('¿Qué pasa? Nada… ¡Ya! Bueno... Sigue.')).toEqual([
      '¿Qué pasa?',
      'Nada…',
      '¡Ya!',
      'Bueno...',
      'Sigue.',
    ]);
  });

  it('corta cuando la frase siguiente empieza por un signo de apertura, unas comillas o un número', () => {
    expect(textos('Mira. ¿Ves? «Sí». (Claro.) 64 bytes. "No".')).toEqual([
      'Mira.',
      '¿Ves?',
      '«Sí».',
      '(Claro.)',
      '64 bytes.',
      '"No".',
    ]);
  });

  it('no corta en las abreviaturas ni en las iniciales', () => {
    expect(textos('Mira la pág. 12 y el cap. 3. Lo escribió J. R. Tolkien. Sr. Pérez, fig. 2.')).toEqual([
      'Mira la pág. 12 y el cap. 3.',
      'Lo escribió J. R. Tolkien.',
      'Sr. Pérez, fig. 2.',
    ]);
  });

  it('no corta si después del punto sigue una minúscula', () => {
    expect(textos('Usa p. ej. el método, etc. y sigue. Fin')).toEqual([
      'Usa p. ej. el método, etc. y sigue.',
      'Fin',
    ]);
  });

  it('no corta dentro de un número', () => {
    expect(textos('Son 2.5 GHz y 1.840 obras.')).toEqual(['Son 2.5 GHz y 1.840 obras.']);
  });

  it('cuenta los saltos de línea como espacios y no devuelve frases vacías', () => {
    expect(textos('  Uno\ndos.\n\nTres   ')).toEqual(['Uno\ndos.', 'Tres']);
    expect(textos('   ')).toEqual([]);
    expect(textos('')).toEqual([]);
  });
});

describe('palabras', () => {
  it('reconoce palabras con tilde, números con decimales y nombres con guion', () => {
    expect(lasPalabras('El x86-64 tiene 2,5 GHz;      «ñandú» y él.')).toEqual([
      'El',
      'x86-64',
      'tiene',
      '2,5',
      'GHz',
      'ñandú',
      'y',
      'él',
    ]);
  });

  it('no cuenta los signos sueltos', () => {
    expect(lasPalabras(' — , . ¿? ')).toEqual([]);
  });
});
