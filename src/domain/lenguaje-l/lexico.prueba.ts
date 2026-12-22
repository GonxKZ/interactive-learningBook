import { describe, expect, it } from 'vitest';
import { aplicarArreglo } from './errores.ts';
import { PALABRAS_RESERVADAS, SIMBOLOS, decirFicha } from './fichas.ts';
import { avanzar, candidatas, leerPaso, partirEnFichas } from './lexico.ts';
import { PRINCIPIO, bytesDeTexto, trozoDe } from './posicion.ts';

const clases = (fuente: string): readonly string[] => partirEnFichas(fuente).fichas.map(({ clase }) => clase);
const lexemas = (fuente: string): readonly string[] =>
  partirEnFichas(fuente).fichas.map(({ lexema }) => lexema);
const valores = (fuente: string): readonly unknown[] =>
  partirEnFichas(fuente).fichas.map(({ valor }) => valor);
const codigos = (fuente: string): readonly string[] =>
  partirEnFichas(fuente).errores.map(({ codigo }) => codigo);

describe('las palabras', () => {
  it.each(PALABRAS_RESERVADAS)('`%s` es reservada, y con una letra más es un nombre', (palabra) => {
    expect(clases(palabra)).toEqual([palabra, 'fin']);
    expect(clases(`${palabra}s`)).toEqual(['nombre', 'fin']);
    expect(clases(`_${palabra}`)).toEqual(['nombre', 'fin']);
  });

  it('distingue mayúsculas de minúsculas', () => {
    expect(clases('Si SEA cierto')).toEqual(['nombre', 'nombre', 'cierto', 'fin']);
  });

  it('admite en un nombre las letras del español, cifras y guiones bajos', () => {
    expect(lexemas('año_1 ÁÉÍÓÚÜÑ áéíóúüñ _ z9')).toEqual(['año_1', 'ÁÉÍÓÚÜÑ', 'áéíóúüñ', '_', 'z9', '']);
    expect(codigos('ç')).toEqual(['caracter-desconocido']);
  });

  it('marca `y` y `o` como palabras blandas, que son nombres', () => {
    const { fichas } = partirEnFichas('y o yo');
    expect(fichas.map(({ clase, regla }) => [clase, regla])).toEqual([
      ['nombre', 'palabra-blanda'],
      ['nombre', 'palabra-blanda'],
      ['nombre', 'nombre'],
      ['fin', null],
    ]);
  });
});

describe('la coincidencia más larga', () => {
  it.each([
    [
      'si',
      [
        ['palabra-reservada', 'si'],
        ['nombre', 'si'],
      ],
    ],
    [
      'sino x',
      [
        ['palabra-reservada', 'sino'],
        ['nombre', 'sino'],
      ],
    ],
    [
      'sinónimo',
      [
        ['nombre', 'sinónimo'],
        ['palabra-reservada', 'si'],
      ],
    ],
    [
      'y',
      [
        ['palabra-blanda', 'y'],
        ['nombre', 'y'],
      ],
    ],
    [
      '12.50',
      [
        ['real', '12.50'],
        ['entero', '12'],
      ],
    ],
    ['0..3', [['entero', '0']]],
    ['->', [['simbolo', '->']]],
    ['@', []],
  ])('en `%s` ordena las reglas que encajan', (texto, esperadas) => {
    expect(candidatas(texto, 0).map(({ regla, lexema }) => [regla, lexema])).toEqual(esperadas);
  });

  it('lee todos los símbolos, pegados o separados', () => {
    expect(lexemas(SIMBOLOS.join(' '))).toEqual([...SIMBOLOS, '']);
    expect(lexemas('a->b..c==d!=e<=f>=g++h')).toEqual([
      'a',
      '->',
      'b',
      '..',
      'c',
      '==',
      'd',
      '!=',
      'e',
      '<=',
      'f',
      '>=',
      'g',
      '++',
      'h',
      '',
    ]);
    expect(lexemas('...')).toEqual(['..', '.', '']);
    expect(lexemas('===')).toEqual(['==', '=', '']);
    expect(lexemas('+++')).toEqual(['++', '+', '']);
    expect(lexemas('-->')).toEqual(['-', '->', '']);
  });
});

describe('los números', () => {
  it('guarda las cifras de un entero sin separadores y el valor de un real', () => {
    expect(valores('0 1_000_000 9223372036854775807')).toEqual(['0', '1000000', '9223372036854775807', null]);
    expect(valores('0.0 2.5 6.02e23 1.0e-9 3.5E+2 1_0.2_5')).toEqual([
      0,
      2.5,
      6.02e23,
      1e-9,
      350,
      10.25,
      null,
    ]);
  });

  it('redondea un real que no cabe', () => {
    expect(valores('1.0e400 1.0e-400')).toEqual([Infinity, 0, null]);
  });

  it('no confunde el rango `0..10` ni el campo `1.x` con un real', () => {
    expect(clases('0..10')).toEqual(['entero', '..', 'entero', 'fin']);
    expect(clases('1.x')).toEqual(['entero', '.', 'nombre', 'fin']);
    expect(clases('1 .')).toEqual(['entero', '.', 'fin']);
  });

  it.each([
    ['1_', '1'],
    ['1__0', '10'],
    ['007', '7'],
    ['00', '0'],
    ['0_7', '7'],
    ['9223372036854775808', '0'],
  ])('de `%s`, que está mal escrito, saca `%s` y un solo error', (fuente, valor) => {
    expect(valores(fuente)).toEqual([valor, null]);
    expect(codigos(fuente)).toHaveLength(1);
  });

  it.each([
    ['1_.5', 1.5],
    ['1.5_', 1.5],
    ['1.5e', 1.5],
    ['1.5e-', 1.5],
    ['1_0.5E+', 10.5],
  ])('del real mal escrito `%s` saca %d y un solo error', (fuente, valor) => {
    expect(valores(fuente)).toEqual([valor, null]);
    expect(codigos(fuente)).toHaveLength(1);
  });
});

describe('los textos', () => {
  it('resuelve los escapes', () => {
    expect(valores(String.raw`"a\"b\\c\nd\te" "\u{E1}\u{1F680}\u{41}" ""`)).toEqual([
      'a"b\\c\nd\te',
      'á🚀A',
      '',
      null,
    ]);
  });

  it.each([
    ['0', true],
    ['10FFFF', true],
    ['110000', false],
    ['D7FF', true],
    ['D800', false],
    ['DFFF', false],
    ['E000', true],
  ])('del escalar %s dice si existe: %s', (cifras, existe) => {
    expect(codigos(`"\\u{${cifras}}"`)).toEqual(existe ? [] : ['unicode-inexistente']);
  });

  it.each([
    String.raw`"\u"`,
    String.raw`"\u{}"`,
    String.raw`"\u{12"`,
    String.raw`"\u{G}"`,
    String.raw`"\u{1234567}"`,
  ])('avisa del escape mal escrito en %s', (fuente) => {
    expect(codigos(fuente)).toEqual(['unicode-mal-escrito']);
  });

  it('señala cada escape en su sitio y sigue leyendo el texto', () => {
    const { texto, errores, fichas } = partirEnFichas(String.raw`"año \q y \z"`);
    expect(errores.map(({ tramo }) => trozoDe(texto, tramo))).toEqual([String.raw`\q`, String.raw`\z`]);
    expect(errores.map(({ tramo }) => tramo.inicio.columna)).toEqual([6, 11]);
    expect(fichas[0].valor).toBe('año  y ');
  });

  it.each([
    ['"hola);', '"hola', 'hola'],
    ['"hola)); }', '"hola', 'hola'],
    ['"hola', '"hola', 'hola'],
    ['"a; b', '"a; b', 'a; b'],
    ['"', '"', ''],
    [String.raw`"a\"`, String.raw`"a\"`, String.raw`a\"`],
    ['"a\\', '"a\\', 'a\\'],
    ['");', '"', ''],
  ])('corta el texto sin cerrar %s donde parece que faltaba la comilla', (fuente, lexema, valor) => {
    const { fichas, errores } = partirEnFichas(fuente);
    expect(errores.map(({ codigo }) => codigo)).toEqual(['texto-sin-cerrar']);
    expect(fichas[0]).toMatchObject({ clase: 'texto', lexema, valor });
  });

  it('no deja que un texto pase de línea', () => {
    expect(clases('"a\nb')).toEqual(['texto', 'nombre', 'fin']);
    expect(clases('"a\rb')).toEqual(['texto', 'nombre', 'fin']);
    expect(clases(String.raw`"a\\" b`)).toEqual(['texto', 'nombre', 'fin']);
  });
});

describe('lo que L no conoce', () => {
  it.each([
    ['a && b', ['nombre', 'nombre', 'nombre', 'fin']],
    ['!a', ['no', 'nombre', 'fin']],
    ['a ≤ b', ['nombre', '<=', 'nombre', 'fin']],
    ['a ≥ b', ['nombre', '>=', 'nombre', 'fin']],
    ['a ≠ b', ['nombre', '!=', 'nombre', 'fin']],
    ['a – b — c − d', ['nombre', '-', 'nombre', '-', 'nombre', '-', 'nombre', 'fin']],
    ['a × b ÷ c', ['nombre', '*', 'nombre', '/', 'nombre', 'fin']],
    ['a → b … c', ['nombre', '->', 'nombre', '..', 'nombre', 'fin']],
    ['«hola»', ['texto', 'fin']],
    ['“hola', ['nombre', 'fin']],
    ['a@b', ['nombre', 'nombre', 'fin']],
    ['a[1]', ['nombre', 'fin']],
    ['a[1', ['nombre', 'entero', 'fin']],
    ['a & b', ['nombre', 'nombre', 'fin']],
    ["'a'", ['texto', 'fin']],
    ["'a", ['nombre', 'fin']],
    ['＂a＂', ['texto', 'fin']],
    ['а + ｂ；', ['nombre', '+', 'nombre', ';', 'fin']],
    ['＝＝', ['==', 'fin']],
  ])('en `%s` pone la ficha que tocaba, si la sabe', (fuente, esperadas) => {
    expect(clases(fuente)).toEqual(esperadas);
    expect(codigos(fuente).length).toBeGreaterThan(0);
  });

  it('junta en un solo error los caracteres seguidos que no conoce', () => {
    const { texto, errores } = partirEnFichas('a €€$ b\u00A0\u2003c [[');
    expect(errores.map(({ codigo, tramo }) => [codigo, trozoDe(texto, tramo)])).toEqual([
      ['caracter-desconocido', '€€$'],
      ['espacio-raro', '\u00A0\u2003'],
      ['corchete', '[['],
    ]);
  });

  it('salta enteros los comentarios de C', () => {
    expect(lexemas('a // b c\nd /* e\n f */ g // h')).toEqual(['a', 'd', 'g', '']);
    expect(codigos('a // b\n/* c */ // d')).toEqual([
      'comentario-de-c',
      'comentario-de-c',
      'comentario-de-c',
    ]);
  });

  it('del que no se cierra salta solo su línea', () => {
    expect(lexemas('a /* b c\nd')).toEqual(['a', 'd', '']);
    expect(codigos('a /* b c\nd')).toEqual(['comentario-sin-cerrar']);
  });

  it('salta la marca de orden de bytes, si es lo primero', () => {
    expect(codigos('\uFEFFsea')).toEqual([]);
    expect(codigos('sea\uFEFF')).toEqual(['espacio-raro']);
  });

  it('dice el número de los caracteres que no se ven, y no los escribe', () => {
    for (const invisible of ['\u200B', '\u0000', '\u202E', '\u0301', '\u200B\u200D']) {
      const [error] = partirEnFichas(`a ${invisible} b`).errores;
      expect(error?.codigo).toBe('caracter-invisible');
      expect(error?.mensaje).not.toContain(invisible);
      for (const letra of invisible) {
        const numero = (letra.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0');
        expect(error?.mensaje).toContain(`U+${numero}`);
      }
    }
    expect(partirEnFichas('\u200B\u200B').errores[0]?.mensaje.match(/U\+/gu)).toHaveLength(1);
    // No se lleva el salto de línea, que también es invisible.
    expect(partirEnFichas('\u200B\nb').fichas[0].tramo.inicio.linea).toBe(2);
  });

  it('marca como huecos los sitios en los que se ha perdido algo', () => {
    const huecosDe = (fuente: string): readonly string[] => {
      const { texto, huecos } = partirEnFichas(fuente);
      return huecos.map((tramo) => trozoDe(texto, tramo));
    };
    expect(huecosDe('a @ b [1] “; \' "c')).toEqual(['@', '[1]', '“', "'", '"c']);
    expect(huecosDe('a && b // c\n1e5 \u200B 01 "\\q" ≤ а "hola”')).toEqual([]);
  });
});

describe('los números de otros lenguajes', () => {
  it.each<readonly [fuente: string, clase: string, valor: string | number, arreglo: string | null]>([
    ['0xFF', 'entero', '255', '255'],
    ['0X_f_f', 'entero', '255', '255'],
    ['0b101', 'entero', '5', '5'],
    ['0B1_1', 'entero', '3', '3'],
    ['0o17', 'entero', '15', '15'],
    ['0O7', 'entero', '7', '7'],
    ['0x7FFFFFFFFFFFFFFF', 'entero', '9223372036854775807', '9223372036854775807'],
    ['0x8000000000000000', 'entero', '0', null],
    ['1e5', 'real', 100_000, '1.0e5'],
    ['1_0E-2', 'real', 0.1, '1_0.0e-2'],
    ['1e+3', 'real', 1000, '1.0e+3'],
    ['.5', 'real', 0.5, '0.5'],
    ['.5e1', 'real', 5, '0.5e1'],
    ['5.', 'real', 5, '5.0'],
    ['3u', 'entero', '3', null],
    ['10px2', 'entero', '10', null],
    ['2.5f', 'real', 2.5, null],
    ['2.5ex', 'real', 2.5, null],
    ['1e5x', 'entero', '1', null],
    ['0b12', 'entero', '0', null],
    ['0x', 'entero', '0', null],
    ['0xFG', 'entero', '0', null],
  ])('`%s` es una sola ficha', (fuente, clase, valor, arreglo) => {
    const { fichas, errores } = partirEnFichas(`${fuente};`);
    expect(fichas.map((ficha) => ficha.lexema)).toEqual([fuente, ';', '']);
    expect(fichas[0]).toMatchObject({ clase, valor });
    expect(errores.map((error) => error.arreglo?.cambios[0]?.nuevo ?? null)).toEqual([arreglo]);
  });

  it('un texto con la primera comilla de imprenta se lee entero', () => {
    expect(clases('escribe(“b"); “c”')).toEqual(['nombre', '(', 'texto', ')', ';', 'texto', 'fin']);
    expect(codigos('escribe(“b");')).toEqual(['simbolo-de-imprenta']);
  });

  it('un `//` detrás de un valor y con su `;` dentro puede ser una división', () => {
    const huecos = (fuente: string): number => partirEnFichas(fuente).huecos.length;
    expect(huecos('sea a = 7 // 2;')).toBe(1);
    expect(huecos('sea a = (7) // 2;')).toBe(1);
    expect(huecos('sea a = 7; // b;')).toBe(0);
    expect(huecos('sea a = 7 // dos')).toBe(0);
    expect(huecos('// sea a = 7;')).toBe(0);
  });

  it.each(['0..5', '1...5', 'p.x.5', 'f().5', '1.5.5', '5.x', '0 .x'])(
    'no se inventa ninguno en `%s`',
    (fuente) => {
      expect(codigos(fuente)).toEqual([]);
    },
  );
});

describe('una comilla de otra clase al cerrar', () => {
  it.each([
    ['"hola”);', '"hola”', 'hola', '"hola");'],
    ['"hola»', '"hola»', 'hola', '"hola"'],
    ['"ho”la”', '"ho”', 'ho', '"ho"la”'],
  ])('en `%s` el texto acaba en ella', (fuente, lexema, valor, arreglada) => {
    const { texto, fichas, errores } = partirEnFichas(fuente);
    expect(fichas[0]).toMatchObject({ clase: 'texto', lexema, valor });
    const [error] = errores;
    expect(error?.codigo).toBe('simbolo-de-imprenta');
    expect(error?.arreglo && aplicarArreglo(texto, error.arreglo)).toBe(arreglada);
  });

  it('no se confunde con las que hay dentro de un texto bien cerrado', () => {
    expect(codigos('"dijo “hola” y se fue"')).toEqual([]);
    expect(codigos('"dijo “hola” y se fue')).toEqual(['texto-sin-cerrar']);
  });
});

describe('los corchetes', () => {
  it.each([
    ['[1, [2, 3], 4] a', '[1, [2, 3], 4]'],
    ['[1, 2\n]', '['],
    ['[[1]', '[['],
    [']] ]', ']]'],
    ['[]', '[]'],
    [`[${'1'.repeat(300)}]`, '['],
  ])('en `%s` se juntan los de una lista', (fuente, senalado) => {
    const { texto, errores } = partirEnFichas(fuente);
    expect(errores[0]?.codigo).toBe('corchete');
    expect(trozoDe(texto, errores[0]?.tramo ?? { inicio: PRINCIPIO, fin: PRINCIPIO })).toBe(senalado);
  });
});

describe('las posiciones', () => {
  it('cuenta columnas en caracteres, desplazamiento en bytes e índice en unidades UTF-16', () => {
    const { fichas } = partirEnFichas('sea añ = "🚀" ;');
    expect(
      fichas.map(({ tramo: { inicio } }) => [inicio.columna, inicio.desplazamiento, inicio.indice]),
    ).toEqual([
      [1, 0, 0],
      [5, 4, 4],
      [8, 8, 7],
      [10, 10, 9],
      [14, 17, 14],
      [15, 18, 15],
    ]);
  });

  it('trata igual los tres finales de línea', () => {
    const lugares = (fuente: string): readonly number[][] =>
      partirEnFichas(fuente).fichas.map(({ tramo: { inicio } }) => [inicio.linea, inicio.columna]);
    const esperados = [
      [1, 1],
      [2, 3],
      [4, 1],
      [4, 2],
    ];
    expect(lugares('a\n  b\n\nc')).toEqual(esperados);
    expect(lugares('a\r\n  b\r\n\r\nc')).toEqual(esperados);
    expect(lugares('a\r  b\r\rc')).toEqual(esperados);
  });

  it('normaliza a NFC antes de contar', () => {
    const { texto, fichas } = partirEnFichas('an\u0303o x');
    expect(texto).toBe('año x');
    expect(fichas[1]?.tramo.inicio).toEqual({ linea: 1, columna: 5, desplazamiento: 5, indice: 4 });
  });

  it('avanza sobre cualquier trozo', () => {
    expect(avanzar(PRINCIPIO, 'añ\n🚀')).toEqual({ linea: 2, columna: 2, desplazamiento: 8, indice: 5 });
    expect(bytesDeTexto('a€ñ🚀\u007F\u0080\u07FF\u0800\uFFFF')).toBe(1 + 3 + 2 + 4 + 1 + 2 + 2 + 3 + 3);
  });
});

describe('un paso', () => {
  it('dice qué ha saltado, qué reglas encajaban y dónde acaba', () => {
    const texto = '  # nota\n sino';
    const paso = leerPaso(texto, PRINCIPIO);
    expect(trozoDe(texto, paso.saltado)).toBe('  # nota\n ');
    expect(paso.candidatas.map(({ regla }) => regla)).toEqual(['palabra-reservada', 'nombre']);
    expect(paso.fin.indice).toBe(texto.length);
    const final = leerPaso(texto, paso.fin);
    expect(final).toMatchObject({
      ficha: { clase: 'fin', lexema: '', valor: null },
      candidatas: [],
      errores: [],
    });
  });

  it('nombra la ficha del final con palabras', () => {
    expect(partirEnFichas('a').fichas.map(decirFicha)).toEqual(['`a`', 'el final del programa']);
  });
});
