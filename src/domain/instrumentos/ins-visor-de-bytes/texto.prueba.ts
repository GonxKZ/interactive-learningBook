import { describe, expect, it } from 'vitest';
import { codificar, deLatin1, descodificar, enLatin1, puntoDe, visible } from './texto.ts';

const bytes = (hexadecimal: string): readonly number[] =>
  hexadecimal.split(' ').map((byte) => Number.parseInt(byte, 16));

describe('pasar un texto a UTF-8', () => {
  it('gasta de uno a cuatro bytes', () => {
    expect(codificar('A')).toEqual(bytes('41'));
    expect(codificar('ñ')).toEqual(bytes('c3 b1'));
    expect(codificar('€')).toEqual(bytes('e2 82 ac'));
    expect(codificar('😀')).toEqual(bytes('f0 9f 98 80'));
  });

  it('cambia de largo justo donde dice la norma', () => {
    const largos = [0x7f, 0x80, 0x7ff, 0x800, 0xffff, 0x1_0000, 0x10_ffff].map(
      (punto) => codificar(String.fromCodePoint(punto)).length,
    );
    expect(largos).toEqual([1, 2, 2, 3, 3, 4, 4]);
  });

  it('escribe U+FFFD en lugar de medio par sustituto', () => {
    expect(codificar('\uD83D')).toEqual(bytes('ef bf bd'));
  });
});

describe('leer UTF-8', () => {
  it('da cada carácter con el sitio que ocupa', () => {
    expect(descodificar(bytes('61 c3 b1 e2 82 ac f0 9f 98 80'))).toEqual({
      caracteres: [
        { texto: 'a', desde: 0, cuantos: 1 },
        { texto: 'ñ', desde: 1, cuantos: 2 },
        { texto: '€', desde: 3, cuantos: 3 },
        { texto: '😀', desde: 6, cuantos: 4 },
      ],
      error: null,
    });
  });

  it('se para en el primer byte que no puede ser y dice por qué', () => {
    const casos = [
      ['80', 0, 'es de continuación y no hay ningún carácter empezado'],
      ['61 bf', 1, 'es de continuación y no hay ningún carácter empezado'],
      ['c0 ae', 0, 'daría una forma más larga de lo necesario'],
      ['c1 81', 0, 'daría una forma más larga de lo necesario'],
      ['c0', 0, 'daría una forma más larga de lo necesario'],
      ['c1 41', 0, 'daría una forma más larga de lo necesario'],
      ['c2', 0, 'empieza un carácter de 2 bytes y le faltan bytes detrás'],
      ['e0 80 80', 0, 'daría una forma más larga de lo necesario'],
      ['f0 80 80 80', 0, 'daría una forma más larga de lo necesario'],
      ['ed a0 80', 0, 'daría medio par sustituto, que no es un carácter'],
      ['f4 90 80 80', 0, 'pasa de U+10FFFF, el último punto de código'],
      ['f5 80 80 80', 0, 'pasa de U+10FFFF, el último punto de código'],
      ['f4 8f', 0, 'empieza un carácter de 4 bytes y le faltan bytes detrás'],
      ['f5', 0, 'pasa de U+10FFFF, el último punto de código'],
      ['f7 41', 0, 'pasa de U+10FFFF, el último punto de código'],
      ['ff', 0, 'no empieza ningún carácter'],
      ['c3', 0, 'empieza un carácter de 2 bytes y le faltan bytes detrás'],
      ['63 e2 82', 1, 'empieza un carácter de 3 bytes y le faltan bytes detrás'],
      ['c3 28', 0, 'empieza un carácter de 2 bytes y le faltan bytes detrás'],
    ] as const;
    for (const [entrada, lugar, motivo] of casos) {
      expect(descodificar(bytes(entrada)).error, entrada).toEqual({ lugar, motivo });
    }
  });

  it('conserva lo que había leído antes del error', () => {
    expect(
      descodificar(bytes('63 61 66 e9'))
        .caracteres.map(({ texto }) => texto)
        .join(''),
    ).toBe('caf');
  });
});

describe('Latin-1', () => {
  it('cada byte es el punto de código con su número', () => {
    expect(deLatin1(bytes('63 61 66 c3 a9'))).toBe('cafÃ©');
    expect(enLatin1('cafÃ©')).toEqual(bytes('63 61 66 c3 a9'));
  });

  it('no puede escribir lo que pasa de U+00FF', () => {
    expect(enLatin1('5 €')).toBeNull();
  });
});

describe('un punto de código', () => {
  it('se escribe con cuatro cifras como mínimo', () => {
    expect(['a', 'ñ', '😀'].map(puntoDe)).toEqual(['U+0061', 'U+00F1', 'U+1F600']);
  });
});

describe('enseñar un texto', () => {
  it('pone el número de los códigos de control, que no tienen dibujo', () => {
    expect(visible('cafÃ\u0083Â©')).toBe('cafÃ‹83›Â©');
    expect(visible('una\nlínea')).toBe('una‹0a›línea');
    expect(visible('ñ €')).toBe('ñ €');
  });

  it('protege lo que el libro leería como una marca', () => {
    expect(visible('[*`\\')).toBe('\\[\\*\\`\\\\');
  });
});
