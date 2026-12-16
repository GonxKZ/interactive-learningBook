import { describe, expect, it } from 'vitest';
import { dondeDifieren, esqueleto, respetaElOriginal } from './ortografia.ts';

describe('esqueleto', () => {
  it('quita las tildes, la virgulilla de la eñe y las diéresis', () => {
    expect(esqueleto('Qué año añadió la ambigüedad de Martin-Löf')).toBe(
      'Que ano anadio la ambiguedad de Martin-Lof',
    );
  });

  it('da lo mismo con la tilde compuesta que con la tilde como marca aparte', () => {
    expect(esqueleto('compilación'.normalize('NFC'))).toBe('compilacion');
    expect(esqueleto('compilación'.normalize('NFD'))).toBe('compilacion');
  });

  it('deja los signos de apertura y cualquier otra marca', () => {
    expect(esqueleto('¿≮2%? ¡cafè! N\u0336O')).toBe('¿≮2%? ¡cafè! N\u0336O');
  });

  it('respeta mayúsculas, espacios, cifras y puntuación', () => {
    expect(esqueleto('  CPU  x86-64 (10x!) ')).toBe('  CPU  x86-64 (10x!) ');
  });
});

describe('respetaElOriginal', () => {
  it.each([
    ['compilacion optimizante', 'compilación optimizante'],
    ['el diseno', 'el diseño'],
    ['EL DISENO', 'EL DISEÑO'],
    ['Ambiguedad de punteros', 'Ambigüedad de punteros'],
    ['PINGUINO', 'PINGÜINO'],
    ['Algebra, Exito, Indice, Optimo, Ultimo', 'Álgebra, Éxito, Índice, Óptimo, Último'],
    ['Ultimo dia, aun asi, tu', 'Último día, aún así, tú'],
    ['Por que un puntero no es un entero', 'Por qué un puntero no es un entero'],
    ['requería mas memoria', 'requería más memoria'],
    ['(Chambers/Holzle/Ungar)', '(Chambers/Hölzle/Ungar)'],
    ['Per Martin-Lof', 'Per Martin-Löf'],
    ['Holzle y Ungar', 'Hölzle y Ungar'],
    ['Gödel, Erdős y Asanović publicaron mas', 'Gödel, Erdős y Asanović publicaron más'],
    ['mejora <2% y a -> b', 'mejora <2% y a -> b'],
    ['', ''],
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
    ['un menor que negado', 'mejora <2%', 'mejora ≮2%'],
    ['un mayor que negado', 'pierde >93%', 'pierde ≯93%'],
    ['un igual negado', 'C++ = lento', 'C++ ≠ lento'],
    ['una flecha negada', 'a -> b', 'a -≯ b'],
    ['un tachado', 'NO implica', 'N\u0336O\u0336 implica'],
    ['un acento grave', 'cafe', 'cafè'],
    ['una cedilla', 'Francois', 'François'],
    ['un caron', 'Asanovic', 'Asanovič'],
    ['marcas invisibles', 'la RAM', 'la R\u034FA\uFE0FM'],
    ['cuarenta marcas sobre una letra', 'Turing', `T${'\u0301'.repeat(40)}uring`],
    ['dos tildes sobre la misma vocal', 'que', 'qué\u0301'],
    ['una tilde sobre una consonante', 'con', 'coń'],
    ['una virgulilla sobre una vocal', 'pan', 'pãn'],
    ['una diéresis sobre la a', 'cada', 'cäda'],
    ['una diéresis sobre la o fuera de un nombre de la lista', 'como', 'cömo'],
    ['una diéresis sobre la o en un nombre que no está en la lista', 'Lofgren', 'Löfgren'],
    ['una tilde sobre el punto que sigue a un apellido de la lista', 'Martin-Löf.', 'Martin-Löf.\u0301'],
    ['un signo de interrogación de apertura', 'Que significa?', '¿Qué significa?'],
    ['un signo de exclamación de apertura', 'C++ = lento', 'C¡++ = lento'],
    ['quitar una tilde que traía el original', 'requería una tabla', 'requeria una tabla'],
    ['cambiar la marca que traía el original', 'requería', 'requerïa'],
    ['una marca suelta al principio', 'abc', '\u0338abc'],
    ['una marca sola donde no había nada', '', '\u0301'],
  ])('rechaza %s', (_caso, original, corregido) => {
    expect(respetaElOriginal(original, corregido)).toBe(false);
  });
});

describe('dondeDifieren', () => {
  it('no señala nada si el corregido respeta el original', () => {
    expect(dondeDifieren('el diseno', 'el diseño')).toBeNull();
  });

  it('dice qué pasa y muestra diez caracteres a cada lado del primer sitio que falla', () => {
    expect(dondeDifieren('Llevó el puente al hardware real', 'Llevó el puenta al hardware real')).toEqual({
      motivo: 'cambia, quita o añade un carácter',
      original: 'ó el puente al hardw',
      corregido: 'ó el puenta al hardw',
    });
  });

  it('señala una marca que la regla no admite', () => {
    expect(dondeDifieren('mejora <2% en la', 'mejora ≮2% en la')).toEqual({
      motivo: 'pone una marca que la regla no admite',
      original: 'mejora <2% en la',
      corregido: 'mejora ≮2% en la',
    });
  });

  it('señala una marca del original que desaparece', () => {
    expect(dondeDifieren('requería', 'requeria')).toEqual({
      motivo: 'quita o cambia una marca que ya traía el original',
      original: 'requería',
      corregido: 'requeria',
    });
  });

  it('trata las marcas sueltas del principio como un carácter más', () => {
    expect(dondeDifieren('\u0301\u0301x', '\u0301x')).toEqual({
      motivo: 'quita o cambia una marca que ya traía el original',
      original: '\u0301\u0301x',
      corregido: '\u0301x',
    });
  });

  it('señala un carácter de más al final', () => {
    expect(dondeDifieren('abc', 'abcd')).toEqual({
      motivo: 'cambia, quita o añade un carácter',
      original: 'abc',
      corregido: 'abcd',
    });
  });

  it('señala un carácter de menos al final', () => {
    expect(dondeDifieren('abcd', 'abc')).toEqual({
      motivo: 'cambia, quita o añade un carácter',
      original: 'abcd',
      corregido: 'abc',
    });
  });
});
