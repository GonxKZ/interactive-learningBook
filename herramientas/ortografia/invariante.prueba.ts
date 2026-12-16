import { describe, expect, it } from 'vitest';
import { dondeDifieren, esqueleto, respetaElOriginal } from './invariante.ts';

describe('esqueleto', () => {
  it('quita tildes, eñes, diéresis y signos de apertura, y deja todo lo demás', () => {
    expect(esqueleto('¿Qué año añadió la ambigüedad?')).toBe('Que ano anadio la ambiguedad?');
  });

  it('da lo mismo con la tilde compuesta que con la tilde como marca aparte', () => {
    expect(esqueleto('compilación'.normalize('NFC'))).toBe('compilacion');
    expect(esqueleto('compilación'.normalize('NFD'))).toBe('compilacion');
  });

  it('también quita los diacríticos de nombres de otras lenguas', () => {
    expect(esqueleto('Per Martin-Löf, Urs Hölzle, Krste Asanović')).toBe(
      'Per Martin-Lof, Urs Holzle, Krste Asanovic',
    );
  });

  it('respeta mayúsculas, espacios, cifras y puntuación', () => {
    expect(esqueleto('  CPU  x86-64 (¡10x!) ')).toBe('  CPU  x86-64 (10x!) ');
  });
});

describe('respetaElOriginal', () => {
  it.each([
    ['compilacion optimizante', 'compilación optimizante'],
    ['el diseno', 'el diseño'],
    ['Ambiguedad de punteros', 'Ambigüedad de punteros'],
    ['Por que un puntero no es un entero', 'Por qué un puntero no es un entero'],
    ['Que significa?', '¿Qué significa?'],
    ['(Chambers/Holzle/Ungar)', '(Chambers/Hölzle/Ungar)'],
  ])('acepta «%s» → «%s»', (original, corregido) => {
    expect(respetaElOriginal(original, corregido)).toBe(true);
  });

  it.each([
    ['una letra distinta', 'Tende el puente', 'Tiende el puente'],
    ['una letra de menos', 'retroreferencias', 'retrorreferencias'],
    ['otra mayúscula', 'la cpu', 'la CPU'],
    ['un espacio de más', 'cache-oblivious', 'cache- oblivious'],
    ['otra puntuación', 'C++ y Rust', 'C++, y Rust'],
    ['un salto de línea', 'dos frases', 'dos\nfrases'],
  ])('rechaza %s', (_motivo, original, corregido) => {
    expect(respetaElOriginal(original, corregido)).toBe(false);
  });
});

describe('dondeDifieren', () => {
  it('no señala nada si el corregido respeta el original', () => {
    expect(dondeDifieren('el diseno', 'el diseño')).toBeNull();
  });

  it('muestra diez caracteres a cada lado del primero distinto, ya sin tildes', () => {
    expect(dondeDifieren('Llevó el puente al hardware real', 'Llevó el puenta al hardware real')).toEqual({
      original: 'o el puente al hardw',
      corregido: 'o el puenta al hardw',
    });
  });

  it('señala también la diferencia de longitud al final', () => {
    expect(dondeDifieren('abc', 'abcd')).toEqual({ original: 'abc', corregido: 'abcd' });
  });
});
