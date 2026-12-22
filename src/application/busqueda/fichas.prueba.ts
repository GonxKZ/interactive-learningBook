import { describe, expect, it } from 'vitest';
import { MARCA, PRIMERA_DEL_VOCABULARIO, juntar, trocear, vestir } from './fichas.ts';
import type { Costumbre, Trozo } from './fichas.ts';
import { palabrasDe } from './texto.ts';

const enMinusculas = (palabra: string): readonly string[] => [palabra.toLowerCase(), palabra];

describe('partir un texto en trozos', () => {
  it.each<[string, Costumbre, readonly Trozo[]]>([
    ['línea de caché', 'tal-cual', ['línea', 'de', 'caché']],
    ['La TLB por dentro', 'mayuscula-inicial', ['la', 'TLB', 'por', 'dentro']],
    [
      'Time, Clocks, and the Ordering',
      'mayusculas',
      ['time', ', ', 'clocks', ', ', 'and', 'the', 'ordering'],
    ],
    ['¿Por qué (no)?', 'mayuscula-inicial', ['¿', 'por', 'qué', ' (', 'no', ')?']],
    ['linea-de-cache', 'identificador', ['linea', 'de', 'cache']],
    ['16_pap', 'identificador', ['16', '_', 'pap']],
    ['', 'tal-cual', []],
    ['—', 'tal-cual', ['—']],
  ])('«%s» (%s)', (texto, costumbre, trozos) => {
    expect(trocear(texto, costumbre, enMinusculas)).toEqual(trozos);
  });

  it('marca la palabra que no sigue la costumbre de su texto', () => {
    expect(trocear('vtable por dentro', 'mayuscula-inicial', enMinusculas)).toEqual([
      MARCA.literal,
      'vtable',
      'por',
      'dentro',
    ]);
    expect(trocear('Read in order', 'mayusculas', enMinusculas)).toEqual([
      'read',
      'in',
      MARCA.literal,
      'order',
    ]);
    expect(trocear('cuánto-dura', 'identificador', enMinusculas)).toEqual([MARCA.literal, 'cuánto', 'dura']);
  });

  it('guarda la primera de las formas que sirve', () => {
    expect(trocear('Lamport', 'mayuscula-inicial', (palabra) => [palabra, palabra.toLowerCase()])).toEqual([
      'Lamport',
    ]);
    expect(trocear('pagina', 'identificador', () => ['marco', 'página'])).toEqual(['página']);
  });
});

describe('vestir una palabra según la costumbre de su texto', () => {
  it('al principio, con mayúscula en los dos casos; después, solo si todas la llevan', () => {
    expect(vestir('caché', 'mayuscula-inicial', true)).toBe('Caché');
    expect(vestir('caché', 'mayuscula-inicial', false)).toBe('caché');
    expect(vestir('clocks', 'mayusculas', false)).toBe('Clocks');
    expect(vestir('the', 'mayusculas', false)).toBe('the');
    expect(vestir('the', 'mayusculas', true)).toBe('The');
  });

  it('en un identificador, sin mayúsculas ni tildes; tal cual, como está', () => {
    expect(vestir('Página', 'identificador', true)).toBe('pagina');
    expect(vestir('caché', 'tal-cual', true)).toBe('caché');
  });
});

describe('volver a juntar un texto', () => {
  const palabras = ['pieza', 'de', ' «', '»', 'TLB', '_'];
  const [PIEZA = 0, DE = 0, ABRE = 0, CIERRA = 0, TLB = 0, RAYA = 0] = palabras.map(
    (_, cual) => PRIMERA_DEL_VOCABULARIO + cual,
  );
  const vocabulario = {
    texto: (ficha: number): string => palabras[ficha - PRIMERA_DEL_VOCABULARIO] ?? '',
    esPalabra: (ficha: number): boolean =>
      palabrasDe(palabras[ficha - PRIMERA_DEL_VOCABULARIO] ?? '').length > 0,
  };
  const leer = (fichas: readonly number[], costumbre: Costumbre): string =>
    juntar(fichas, costumbre, vocabulario, (marca) => `<${marca}>`);

  it('pone el separador entre palabra y palabra, y ninguno junto a un signo o a un hueco', () => {
    expect(leer([PIEZA, DE, ABRE, MARCA.tituloDelPadre, CIERRA], 'mayuscula-inicial')).toBe(
      `Pieza de «<${MARCA.tituloDelPadre}>»`,
    );
    expect(leer([PIEZA, DE, TLB], 'identificador')).toBe('pieza-de-tlb');
    expect(leer([PIEZA, RAYA, DE], 'identificador')).toBe('pieza_de');
    expect(leer([MARCA.alias, PIEZA, DE], 'tal-cual')).toBe(`<${MARCA.alias}>pieza de`);
  });

  it('la marca solo vale para la palabra que la sigue', () => {
    expect(leer([MARCA.literal, PIEZA, PIEZA], 'mayusculas')).toBe('pieza Pieza');
    expect(leer([MARCA.literal, TLB, TLB], 'identificador')).toBe('TLB-tlb');
  });

  it('la mayúscula inicial es de la primera palabra, no del primer signo', () => {
    expect(leer([ABRE, PIEZA, PIEZA], 'mayuscula-inicial')).toBe(' «Pieza pieza');
  });
});
