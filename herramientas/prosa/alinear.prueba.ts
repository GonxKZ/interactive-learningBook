import { describe, expect, it } from 'vitest';
import { alinear, sitiosDe } from './alinear.ts';

describe('alinear lo que se ve con lo que está escrito', () => {
  it('un texto escrito tal cual es un solo tramo en su sitio', () => {
    expect(alinear('hola mundo', 'xx hola mundo', 3)).toEqual([{ texto: 'hola mundo', inicio: 3 }]);
  });

  it('parte el texto donde el archivo tiene algo que no se ve, como un escape', () => {
    expect(alinear('a * b', 'a \\* b', 0)).toEqual([
      { texto: 'a ', inicio: 0 },
      { texto: '* b', inicio: 3 },
    ]);
  });

  it('salta la sangría de las líneas de continuación', () => {
    expect(alinear('uno\ndos', '0123456789uno\n   dos', 10)).toEqual([
      { texto: 'uno\n', inicio: 10 },
      { texto: 'dos', inicio: 17 },
    ]);
  });

  it('si un carácter no aparece cerca, lo coloca donde iba y sigue', () => {
    expect(alinear('a<b', 'a&lt;b', 0)).toEqual([
      { texto: 'a<', inicio: 0 },
      { texto: 'b', inicio: 5 },
    ]);
  });

  it('reconoce un escape que no se parece a lo que vale', () => {
    // El salto de línea de verdad, al final, queda cerca y no es el que se busca.
    expect(alinear('a\nb', 'a\\nb;\n', 0)).toEqual([
      { texto: 'a\n', inicio: 0 },
      { texto: 'b', inicio: 3 },
    ]);
    for (const escape of ['\\u202F', '\\u{202f}']) {
      expect(alinear('49\u202f252', `49${escape}252`, 0)).toEqual([
        { texto: '49\u202f', inicio: 0 },
        { texto: '252', inicio: 2 + escape.length },
      ]);
    }
    expect(alinear('a\tb\rc', 'a\\tb\\rc', 0).map(({ inicio }) => inicio)).toEqual([0, 3, 6]);
    expect(alinear('a\u00b0b', 'a\\xb0b', 0).map(({ inicio }) => inicio)).toEqual([0, 5]);
  });

  it('un texto vacío no da tramos', () => {
    expect(alinear('', 'algo', 0)).toEqual([]);
  });
});

describe('dónde está cada carácter', () => {
  it('cuenta lo que ocupa un escape, también si es el último o si el carácter vale por dos', () => {
    expect(sitiosDe('5\u00A0ms', '«5\\u00A0ms»', 1)).toEqual([1, 2, 8, 9]);
    expect(sitiosDe('a😀b', 'a😀b', 0)).toEqual([0, 1, 2, 3]);
    expect(sitiosDe('', 'algo', 0)).toEqual([]);
  });
});
