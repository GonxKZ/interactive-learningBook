import { describe, expect, test } from 'vitest';
import { bytesDeTexto, tramos } from './texto.ts';

const bytes = (hexadecimal: string) =>
  (hexadecimal.match(/../gu) ?? []).map((par) => Number.parseInt(par, 16));

describe('bytesDeTexto', () => {
  test.each([
    ['utf8', 'A', '41'],
    ['utf8', 'ñ', 'c3b1'],
    ['utf8', '€', 'e282ac'],
    ['utf8', '😀', 'f09f9880'],
    ['utf8', 'año', '61c3b16f'],
    ['utf8', '\u007f\u0080\u07ff\u0800\uffff\u{10000}\u{10ffff}', '7fc280dfbfe0a080efbfbff0908080f48fbfbf'],
    ['utf16', 'A', '0041'],
    ['utf16', '€', '20ac'],
    ['utf16', '😀', 'd83dde00'],
  ] as const)('en %s, «%s» son %s', (tipo, texto, hexadecimal) => {
    expect(bytesDeTexto(tipo, texto)).toEqual(bytes(hexadecimal));
  });

  test('media pareja de UTF-16 no es un carácter', () => {
    expect(bytesDeTexto('utf8', '\ud83d')).toBeNull();
    expect(bytesDeTexto('utf16', 'a\ude00')).toBeNull();
  });
});

describe('tramos', () => {
  test('cada carácter, con los bits que marcan dónde empieza y los que lo nombran', () => {
    expect(tramos('utf8', bytes('41c3b1e282acf09f9880'))).toEqual([
      { desde: 0, cuantos: 1, codigo: 0x41, motivo: null, marcas: [0x80] },
      { desde: 1, cuantos: 2, codigo: 0xf1, motivo: null, marcas: [0xe0, 0xc0] },
      { desde: 3, cuantos: 3, codigo: 0x20ac, motivo: null, marcas: [0xf0, 0xc0, 0xc0] },
      { desde: 6, cuantos: 4, codigo: 0x1f600, motivo: null, marcas: [0xf8, 0xc0, 0xc0, 0xc0] },
    ]);
  });

  test('en UTF-16 solo llevan marca las parejas', () => {
    expect(tramos('utf16', bytes('20acd83dde00'))).toEqual([
      { desde: 0, cuantos: 2, codigo: 0x20ac, motivo: null, marcas: [0, 0] },
      { desde: 2, cuantos: 4, codigo: 0x1f600, motivo: null, marcas: [0xfc, 0, 0xfc, 0] },
    ]);
  });

  test.each([
    ['un byte de continuación suelto', 'b1', [1]],
    ['una secuencia cortada', 'c3', [1]],
    ['una secuencia cortada antes de otro carácter', 'e28241', [2, 1]],
    ['la forma demasiado larga de U+0000', 'c080', [1, 1]],
    ['otra forma demasiado larga', 'e08080', [1, 1, 1]],
    ['media pareja escrita en UTF-8', 'eda080', [1, 1, 1]],
    ['un código mayor que U+10FFFF', 'f4908080', [1, 1, 1, 1]],
    ['una forma larga de cuatro bytes', 'f0808080', [1, 1, 1, 1]],
    ['un byte que nunca aparece', 'ff41', [1, 1]],
  ])('%s no forma ningún carácter', (_, hexadecimal, cuantos) => {
    const leidos = tramos('utf8', bytes(hexadecimal));
    expect(leidos.map((tramo) => tramo.cuantos)).toEqual(cuantos);
    expect(leidos[0]).toMatchObject({
      codigo: null,
      marcas: Array.from({ length: cuantos[0] ?? 0 }, () => 0),
    });
  });

  test('justo dentro de los límites sí', () => {
    expect(tramos('utf8', bytes('ed9fbf'))).toMatchObject([{ codigo: 0xd7ff }]);
    expect(tramos('utf8', bytes('ee8080'))).toMatchObject([{ codigo: 0xe000 }]);
    expect(tramos('utf8', bytes('e0a080'))).toMatchObject([{ codigo: 0x800 }]);
    expect(tramos('utf8', bytes('f0908080'))).toMatchObject([{ codigo: 0x10000 }]);
    expect(tramos('utf8', bytes('f48fbfbf'))).toMatchObject([{ codigo: 0x10ffff }]);
  });

  test('en UTF-16, media pareja suelta no forma ningún carácter', () => {
    expect(tramos('utf16', bytes('d83d0041'))).toMatchObject([
      { desde: 0, cuantos: 2, codigo: null },
      { desde: 2, cuantos: 2, codigo: 0x41 },
    ]);
    expect(tramos('utf16', bytes('de00d83d'))).toMatchObject([{ codigo: null }, { codigo: null }]);
    expect(tramos('utf16', bytes('dbffdfff'))).toMatchObject([{ codigo: 0x10ffff }]);
  });
});

describe('por qué unos bytes no forman ningún carácter', () => {
  test.each([
    ['80', 'continuacion-suelta'],
    ['bf', 'continuacion-suelta'],
    ['c0ae', 'demasiado-largo'],
    ['c1bf', 'demasiado-largo'],
    ['e09fbf', 'demasiado-largo'],
    ['f08fbfbf', 'demasiado-largo'],
    ['c3', 'incompleto'],
    ['c341', 'incompleto'],
    ['c3c3', 'incompleto'],
    ['e0a041', 'incompleto'],
    ['ed9f', 'incompleto'],
    ['f09080', 'incompleto'],
    ['f48f', 'incompleto'],
    ['eda080', 'sustituto'],
    ['f4908080', 'fuera-de-unicode'],
    ['f5808080', 'fuera-de-unicode'],
    ['f7bfbfbf', 'fuera-de-unicode'],
    ['f8', 'no-empieza-nada'],
    ['ff', 'no-empieza-nada'],
  ])('%s: %s', (hexadecimal, motivo) => {
    expect(tramos('utf8', bytes(hexadecimal))[0]?.motivo).toBe(motivo);
  });

  test('en UTF-16, por qué lado se ha quedado suelta la pareja', () => {
    expect(tramos('utf16', bytes('de00d83d')).map(({ motivo }) => motivo)).toEqual([
      'segunda-suelta',
      'primera-suelta',
    ]);
  });
});
