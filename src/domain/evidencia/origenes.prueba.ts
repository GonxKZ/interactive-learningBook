import { describe, expect, it } from 'vitest';
import type { Tramo } from './evidencia.ts';
import { finDeLaMacro, origenesDe, posicionesPorByte } from './origenes.ts';
import type { NodoDelCodigo, Operacion } from './origenes.ts';
import { textoDeTramo } from './trozo.ts';

const CODIGO = `static long total;
#define DOBLE(x) ((x) * 2)

long suma(const long *v, long n) {
    static long veces;
    long s = 0; /* año */ s++;
    for (long i = 0; i < n; i++) {
        s += v[i];
    }
    if (s > 10) s = DOBLE(s);
    return cuenta(s) + pila.alto(v);
}
`;

/** Un nodo que ocupa el trozo que se le dice. El segundo «largo» cuenta desde el principio del trozo. */
function nodo(
  clase: string,
  trozo: string | null,
  resto: Partial<Omit<NodoDelCodigo, 'clase' | 'tramo'>> = {},
  codigo = CODIGO,
): NodoDelCodigo {
  const desde = trozo === null ? -1 : codigo.indexOf(trozo);
  return {
    clase,
    simbolo: '',
    nombra: null,
    lugar: null,
    hijos: [],
    ...resto,
    tramo: trozo === null || desde === -1 ? null : { desde, hasta: desde + trozo.length },
  };
}

const hasta = (principio: string, final: string): string =>
  CODIGO.slice(CODIGO.indexOf(principio), CODIGO.lastIndexOf(final) + final.length);

const BUCLE = hasta('for (long', '    }');
const CUERPO = hasta('{\n    static', '}');
const ARGUMENTO = CODIGO.indexOf('cuenta(s)') + 'cuenta('.length;
const llamada = nodo('CallExpr', 'cuenta(s)', {
  hijos: [
    nodo('ImplicitCastExpr', 'cuenta', { hijos: [nodo('DeclRefExpr', 'cuenta', { nombra: 'funcion' })] }),
    { ...nodo('DeclRefExpr', null), tramo: { desde: ARGUMENTO, hasta: ARGUMENTO + 1 } },
  ],
});
const deMetodo = nodo('CXXMemberCallExpr', 'pila.alto(v)', {
  hijos: [nodo('MemberExpr', 'pila.alto', { nombra: 'funcion', hijos: [nodo('DeclRefExpr', 'pila')] })],
});
const cuerpo = nodo('CompoundStmt', CUERPO, {
  hijos: [
    nodo('DeclStmt', 'static long veces;', {
      hijos: [nodo('VarDecl', 'static long veces', { simbolo: 'veces', nombra: 'estatica' })],
    }),
    nodo('DeclStmt', 'long s = 0;', {
      hijos: [nodo('VarDecl', 'long s = 0', { simbolo: 's', hijos: [nodo('IntegerLiteral', '0')] })],
    }),
    nodo('ForStmt', BUCLE, {
      hijos: [
        nodo('', null),
        nodo('BinaryOperator', 'i < n'),
        nodo('CompoundStmt', hasta('{\n        s +=', '    }'), {
          hijos: [
            nodo('CompoundAssignOperator', 's += v[i]', { hijos: [nodo('ArraySubscriptExpr', 'v[i]')] }),
          ],
        }),
      ],
    }),
    nodo('IfStmt', 'if (s > 10) s = DOBLE(s)', {
      hijos: [nodo('BinaryOperator', 's = DOBLE(s)', { hijos: [nodo('ParenExpr', 'DOBLE(s)')] })],
    }),
    nodo('ReturnStmt', 'return cuenta(s) + pila.alto(v)', {
      hijos: [nodo('BinaryOperator', 'cuenta(s) + pila.alto(v)', { hijos: [llamada, deMetodo] })],
    }),
  ],
});
const arbol: readonly NodoDelCodigo[] = [
  nodo('VarDecl', 'static long total', { simbolo: 'total', nombra: 'estatica', lugar: 12 }),
  nodo('FunctionDecl', hasta('long suma', '}'), {
    simbolo: 'suma',
    lugar: CODIGO.indexOf('suma('),
    hijos: [nodo('ParmVarDecl', 'const long *v', { simbolo: 'v' }), cuerpo],
  }),
];
const origenes = origenesDe(CODIGO, arbol);

const lineaDe = (trozo: string): number => CODIGO.slice(0, CODIGO.indexOf(trozo)).split('\n').length;
/** El punto de depuración que cae en la primera letra de `marca`, dentro de la línea donde está `trozo`. */
function punto(trozo: string, marca = trozo): { linea: number; columna: number } {
  const linea = lineaDe(trozo);
  const texto = CODIGO.split('\n')[linea - 1] ?? '';
  const enElTrozo = texto.indexOf(trozo) + trozo.indexOf(marca);
  return { linea, columna: Buffer.byteLength(texto.slice(0, enElTrozo)) + 1 };
}
const leer = (tramo: Tramo | null): string | null => (tramo === null ? null : textoDeTramo(CODIGO, tramo));
const origen = (trozo: string, marca = trozo, hace: Operacion = 'otra'): string | null =>
  leer(origenes.delPunto(punto(trozo, marca), hace));

describe('de un punto de depuración al código', () => {
  it.each([
    ['s += v[i]', '+=', 's += v[i]'],
    ['s += v[i]', 'v', 'v[i]'],
    ['i < n', '<', 'i < n'],
    ['long s = 0', 's', 'long s = 0'],
    ['long s = 0', '0', '0'],
    ['return cuenta', 'return', 'return cuenta(s) + pila.alto(v)'],
    ['const long *v', '*', 'const long *v'],
  ])('en «%s», el punto que cae en «%s» sale de «%s»', (trozo, marca, esperado) => {
    expect(origen(trozo, marca)).toBe(esperado);
  });

  it('de lo que gobierna otras líneas, solo la palabra o la llave', () => {
    expect(origen('for (long')).toBe('for');
    expect(origen('if (s > 10)')).toBe('if');
    expect(leer(origenes.delPunto({ linea: 12, columna: 1 }, 'otra'))).toBe('}');
    expect(leer(origenes.delPunto({ linea: 4, columna: 34 }, 'otra'))).toBe('{');
  });

  it('una macro cuenta con sus argumentos', () => {
    expect(origen('DOBLE(s)')).toBe('DOBLE(s)');
  });

  it('nombrar una función no cuesta nada: lo que cuenta es llamarla', () => {
    expect(origen('cuenta(s)')).toBe('cuenta(s)');
    expect(origen('cuenta(s)', 'cuenta', 'llama')).toBe('cuenta(s)');
    // Clang sitúa la llamada a un método en el nombre del método.
    expect(origen('pila.alto(v)', 'alto')).toBe('pila.alto(v)');
    // Y g++, en el paréntesis.
    expect(origen('cuenta(s)', '(', 'llama')).toBe('cuenta(s)');
    expect(origen('pila.alto(v)', '(', 'llama')).toBe('pila.alto(v)');
    expect(origen('pila.alto(v)', 'pila')).toBe('pila');
    expect(origen('pila.alto(v)', 'pila', 'llama')).toBe('pila.alto(v)');
  });

  it('una llamada cuyo punto no está en lo que se llama no sube a ninguna llamada', () => {
    expect(origen('cuenta(s)', 's', 'llama')).toBe('s');
    expect(origen('s += v[i]', '+=', 'llama')).toBe('s += v[i]');
  });

  describe('las expresiones que se sitúan en su primera letra', () => {
    const codigo = 'x = m[i][j] ; y = a > b ? a : b ;';
    const suyo = (clase: string, trozo: string, ...hijos: NodoDelCodigo[]): NodoDelCodigo =>
      nodo(clase, trozo, { hijos }, codigo);
    const nodos = [
      suyo(
        'BinaryOperator',
        'x = m[i][j]',
        suyo('ArraySubscriptExpr', 'm[i][j]', suyo('ArraySubscriptExpr', 'm[i]', suyo('DeclRefExpr', 'm'))),
      ),
      suyo(
        'BinaryOperator',
        'y = a > b ? a : b',
        suyo(
          'ConditionalOperator',
          'a > b ? a : b',
          suyo('BinaryOperator', 'a > b', suyo('DeclRefExpr', 'a')),
        ),
      ),
    ];
    const en = (trozo: string, hace: Operacion): string => {
      const tramo = origenesDe(codigo, nodos).delPunto(
        { linea: 1, columna: codigo.indexOf(trozo) + 1 },
        hace,
      );
      return tramo === null ? '' : textoDeTramo(codigo, tramo);
    };

    it('un elemento de un array cuenta entero, se lea o se calcule su dirección', () => {
      expect(en('m[i][j]', 'lee')).toBe('m[i][j]');
      expect(en('m[i][j]', 'otra')).toBe('m[i][j]');
    });

    it('elegir el resultado de una condicional no es leer su primera variable', () => {
      expect(en('a > b', 'otra')).toBe('a > b ? a : b');
      expect(en('a > b', 'lee')).toBe('a');
      expect(en('> b', 'otra')).toBe('a > b');
      expect(en('? a', 'otra')).toBe('a > b ? a : b');
    });
  });

  it('las columnas del compilador son bytes, y aquí se cuentan letras', () => {
    expect(punto('s++').columna).toBe(28);
    expect(origenes.delPunto({ linea: 6, columna: 28 }, 'otra')).toEqual({
      linea: 6,
      columna: 27,
      lineaFinal: 6,
      columnaFinal: 28,
    });
  });

  it('si solo se sabe la línea, sale la cabecera de la función o la línea entera', () => {
    expect(leer(origenes.delPunto({ linea: 4, columna: 0 }, 'otra'))).toBe(
      'long suma(const long *v, long n)',
    );
    expect(leer(origenes.delPunto({ linea: 8, columna: 0 }, 'otra'))).toBe('s += v[i];');
    expect(leer(origenes.delPunto({ linea: 8, columna: 90 }, 'otra'))).toBe('s += v[i];');
  });

  it('en la cabecera de una función, la cabecera', () => {
    expect(origen('long suma')).toBe('long suma(const long *v, long n)');
  });

  it('el compilador deja sin sitio lo que no sale de ninguna línea', () => {
    expect(origenes.delPunto({ linea: 0, columna: 5 }, 'otra')).toBeNull();
    expect(origenes.delPunto({ linea: 400, columna: 1 }, 'otra')).toBeNull();
  });

  it('ocupa el sitio exacto, con el final sin incluir', () => {
    expect(origenes.delPunto(punto('s += v[i]', '+='), 'otra')).toEqual({
      linea: 8,
      columna: 9,
      lineaFinal: 8,
      columnaFinal: 18,
    });
  });

  it('entre dos nodos que ocupan lo mismo no hay diferencia, y el menor gana aunque esté antes', () => {
    const codigo = 'a = b;';
    const suyo = (clase: string, trozo: string): NodoDelCodigo => nodo(clase, trozo, {}, codigo);
    const buscar = (nodos: readonly NodoDelCodigo[]): Tramo | null =>
      origenesDe(codigo, nodos).delPunto({ linea: 1, columna: 5 }, 'otra');
    const esperado = { linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 6 };
    expect(buscar([suyo('DeclRefExpr', 'b'), suyo('BinaryOperator', 'a = b')])).toEqual(esperado);
    expect(buscar([suyo('BinaryOperator', 'a = b'), suyo('DeclRefExpr', 'b')])).toEqual(esperado);
  });
});

describe('sin árbol', () => {
  const sueltos = origenesDe('x <<= año(2) ->* "a\\"b" + \'c\' @ y\n  z', []);
  const en = (columna: number, linea = 1): number => {
    const tramo = sueltos.delPunto({ linea, columna }, 'otra');
    return tramo === null ? -1 : tramo.columnaFinal - tramo.columna;
  };
  it('el origen es el símbolo donde cae el punto', () => {
    expect([en(1), en(3), en(7), en(11), en(12)]).toEqual([1, 3, 3, 1, 1]);
    expect(en(15)).toBe('->*'.length);
    expect(en(19)).toBe('"a\\"b"'.length);
    expect(en(28)).toBe("'c'".length);
    expect(en(32)).toBe(1);
  });
  it('y si solo se sabe la línea, la línea sin sus márgenes', () => {
    expect(sueltos.delPunto({ linea: 2, columna: 0 }, 'otra')).toEqual({
      linea: 2,
      columna: 3,
      lineaFinal: 2,
      columnaFinal: 4,
    });
  });
});

describe('dónde se declara un símbolo', () => {
  it.each([
    ['suma', 'long suma(const long *v, long n)'],
    ['suma.part.0', 'long suma(const long *v, long n)'],
    ['total', 'static long total'],
    ['veces.0', 'static long veces'],
    ['suma.veces', 'static long veces'],
  ])('«%s» es «%s»', (simbolo, esperado) => {
    // «suma.veces» es la forma de Clang, y «suma» también es una función: manda la estática.
    expect(leer(origenes.delSimbolo(simbolo))).toBe(esperado);
  });

  it('lo que no declara el archivo no tiene sitio, y un parámetro no es un símbolo', () => {
    expect(origenes.delSimbolo('printf')).toBeNull();
    expect(origenes.delSimbolo('.LC0')).toBeNull();
    expect(origenes.delSimbolo('v')).toBeNull();
    expect(origenes.delSimbolo('s')).toBeNull();
  });

  it('dos estáticas con el mismo nombre no se distinguen: ninguna', () => {
    const doble = nodo('VarDecl', 'static long veces', { simbolo: 'veces', nombra: 'estatica' });
    const envuelta = nodo('CompoundStmt', CUERPO, { hijos: [doble, doble] });
    expect(origenesDe(CODIGO, [envuelta]).delSimbolo('veces.1')).toBeNull();
  });

  it('de dos declaraciones de una función, la que tiene cuerpo', () => {
    const prototipo = nodo('FunctionDecl', 'suma(const long *v', { simbolo: 'suma' });
    expect(leer(origenesDe(CODIGO, [prototipo, ...arbol]).delSimbolo('suma'))).toBe(
      'long suma(const long *v, long n)',
    );
    expect(leer(origenesDe(CODIGO, [prototipo]).delSimbolo('suma'))).toBe('suma(const long *v');
  });
});

describe('dónde acaba una macro', () => {
  it.each([
    ['M(a, (b), ")") + 1', 'M(a, (b), ")")'],
    ["M ('(')", "M ('(')"],
    ['M + (1)', 'M'],
    ['M', 'M'],
    ['M(a', 'M'],
  ])('en «%s» ocupa «%s»', (codigo, esperado) => {
    expect(codigo.slice(0, finDeLaMacro(codigo, 1))).toBe(esperado);
  });
});

describe('posiciones por byte', () => {
  it('cada byte de una letra lleva a la letra, y al final hay una posición más', () => {
    expect(posicionesPorByte('añ€😀b')).toEqual([0, 1, 1, 2, 2, 2, 3, 3, 3, 3, 5, 6]);
    expect(posicionesPorByte('')).toEqual([0]);
  });
});
