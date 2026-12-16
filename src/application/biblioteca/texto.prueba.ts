import { describe, expect, it } from 'vitest';
import { coincide, palabrasDe, plegar, textoDeBusqueda } from './texto.ts';

describe('plegar el texto para buscar', () => {
  it('quita tildes, diéresis y mayúsculas', () => {
    expect(plegar('Ámbito y Vida Útil')).toBe('ambito y vida util');
    expect(plegar('Stenström')).toBe('stenstrom');
    expect(plegar('Pingüino ÑANDÚ')).toBe('pinguino nandu');
  });

  it('reduce las letras que no se descomponen a las que escribiría cualquiera', () => {
    expect(plegar('Edward Tomasz Napierała')).toBe('edward tomasz napierala');
    expect(plegar('Søren Ærøskøbing')).toBe('soren aeroskobing');
    expect(plegar('Straße')).toBe('strasse');
    expect(plegar('Œuvre')).toBe('oeuvre');
    expect(plegar('Col·lecció, ŀ, Ŀ')).toBe('colleccio, l, l');
  });

  it('iguala las rayas, los guiones y los apóstrofos tipográficos', () => {
    expect(plegar('C++: 1979–1991')).toBe('c++: 1979-1991');
    expect(plegar('Pieces — Ch. 13')).toBe('pieces - ch. 13');
    expect(plegar('Stroustrup’s FAQ')).toBe("stroustrup's faq");
    expect(plegar('x86‒64, 1979―1991, Martin−Löf')).toBe('x86-64, 1979-1991, martin-lof');
  });

  it('quita los caracteres invisibles que trae un texto copiado', () => {
    expect(plegar('Lam\u00ADport')).toBe('lamport');
    expect(plegar('Lam\u200Bport\u200D')).toBe('lamport');
    expect(plegar('\uFEFFTime, \u2060Clocks')).toBe('time, clocks');
  });

  it('aplica cada equivalencia, también en mayúsculas', () => {
    const equivalencias: readonly (readonly [string, string])[] = [
      ['Łł', 'll'],
      ['Đđ', 'dd'],
      ['Øø', 'oo'],
      ['Ææ', 'aeae'],
      ['Œœ', 'oeoe'],
      ['ẞß', 'ssss'],
      ['ı', 'i'],
      ['Þþ', 'thth'],
      ['Ðð', 'dd'],
      ['Ħħ', 'hh'],
      ['ΚΟΣΜΟΣ κόσμος', 'κοσμοσ κοσμοσ'],
      ['a–b—c‐d‑e‒f―g−h', 'a-b-c-d-e-f-g-h'],
      ['’‘‚‹›', "'''''"],
      ['“”„«»', '"'.repeat(5)],
    ];
    for (const [entrada, salida] of equivalencias) expect(plegar(entrada)).toBe(salida);
  });

  it('separa las palabras con un solo espacio y sin bordes', () => {
    expect(plegar('  dos\t\tespacios \n y salto  ')).toBe('dos espacios y salto');
  });

  it('respeta lo que no es una letra latina', () => {
    expect(plegar('こんにちは 世界')).toBe('こんにちは 世界');
    expect(plegar('λ-cálculo')).toBe('λ-calculo');
  });
});

describe('palabras de una búsqueda', () => {
  it('pliega y separa por espacios', () => {
    expect(palabrasDe('  Lamport   1978 ')).toEqual(['lamport', '1978']);
    expect(palabrasDe('')).toEqual([]);
    expect(palabrasDe('   ')).toEqual([]);
  });

  it('no cuenta las comillas que rodean las palabras, sean las que sean', () => {
    expect(palabrasDe('"time clocks"')).toEqual(['time', 'clocks']);
    expect(palabrasDe('«Time, Clocks»')).toEqual(['time,', 'clocks']);
    expect(palabrasDe('„Zeit“ ‚Uhr‘ ‹fin›')).toEqual(['zeit', 'uhr', 'fin']);
    expect(palabrasDe("'Go To' Beej's")).toEqual(['go', 'to', "beej's"]);
    expect(palabrasDe('" \' «»')).toEqual([]);
  });

  it('no repite una palabra', () => {
    expect(palabrasDe('a A á "a" b a')).toEqual(['a', 'b']);
  });
});

describe('coincidir', () => {
  const texto = textoDeBusqueda(['Time, Clocks, and the Ordering of Events', 'Leslie  LAMPORT', '1978']);

  it('prepara cada campo por separado', () => {
    expect(texto).toBe('time, clocks, and the ordering of events\nleslie lamport\n1978');
  });

  it('cada palabra buscada tiene que aparecer, en cualquier orden y aunque sea a medias', () => {
    expect(coincide(['lamport', '1978'], texto)).toBe(true);
    expect(coincide(['1978', 'clock'], texto)).toBe(true);
    expect(coincide(['lamport', 'paxos'], texto)).toBe(false);
  });

  it('sin palabras, todo coincide', () => {
    expect(coincide([], texto)).toBe(true);
  });

  it('una palabra no cruza de un campo a otro', () => {
    expect(coincide(['eventsleslie'], texto)).toBe(false);
    expect(coincide(['events leslie'], texto)).toBe(false);
  });
});
