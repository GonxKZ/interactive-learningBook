import { describe, expect, it } from 'vitest';
import { origenesDe } from './origenes.ts';
import type { Compilador, NodoDelCodigo, Operacion } from './origenes.ts';
import { textoDeTramo } from './trozo.ts';

/** Un programa de una línea, con su árbol, y el origen de lo que un compilador sitúa donde empieza un trozo. */
function programa(codigo: string, ...arbol: readonly Rama[]) {
  const nodo = ({ clase, trozo, hijos, ...resto }: Rama): NodoDelCodigo => {
    const desde = trozo === '' ? -1 : codigo.indexOf(trozo);
    if (trozo !== '' && desde === -1) throw new Error(`«${trozo}» no está en «${codigo}»`);
    const tramo = trozo === '' ? null : { desde, hasta: desde + trozo.length };
    return { clase, tramo, simbolo: '', nombra: null, lugar: null, hijos: hijos.map(nodo), ...resto };
  };
  const nodos = arbol.map(nodo);
  const leer = (tramo: ReturnType<ReturnType<typeof origenesDe>['delNodo']>): string | null =>
    tramo === null ? null : textoDeTramo(codigo, tramo);
  return {
    origen: (compilador: Compilador, trozo: string, hace: Operacion = 'otra'): string | null => {
      const antes = codigo.slice(0, codigo.indexOf(trozo)).split('\n');
      const punto = { linea: antes.length, columna: (antes.at(-1)?.length ?? 0) + 1 };
      return leer(origenesDe(codigo, nodos, compilador).delPunto(punto, hace));
    },
    simbolo: (nombre: string): string | null => leer(origenesDe(codigo, nodos).delSimbolo(nombre)),
  };
}

type Rama = Pick<NodoDelCodigo, 'clase'> &
  Partial<Pick<NodoDelCodigo, 'simbolo' | 'nombra' | 'lugar'>> & {
    readonly trozo: string;
    readonly hijos: readonly Rama[];
  };
const de = (clase: string, trozo: string, ...hijos: Rama[]): Rama => ({ clase, trozo, hijos });

describe('g++', () => {
  const suma = programa(
    'r = c + d ; return a + b ;',
    de(
      'BinaryOperator',
      'r = c + d',
      de('BinaryOperator', 'c + d', de('DeclRefExpr', 'c'), de('DeclRefExpr', 'd')),
    ),
    de(
      'ReturnStmt',
      'return a + b',
      de('BinaryOperator', 'a + b', de('DeclRefExpr', 'a +'), de('DeclRefExpr', 'b')),
    ),
  );

  it('sitúa en su última pieza lo que devuelve un «return»', () => {
    expect(suma.origen('g++', 'b ;')).toBe('a + b');
    expect(suma.origen('g++', 'b ;', 'lee')).toBe('a + b');
    // Lo que no se devuelve está en su sitio.
    expect(suma.origen('g++', 'd ;', 'lee')).toBe('d');
  });

  it('y GCC y Clang, no', () => {
    expect(suma.origen('gcc', 'b ;')).toBe('b');
    expect(suma.origen('clang', 'b ;')).toBe('b');
  });

  it.each([
    ['int r = v[i] + v[0]', 'VarDecl', '] ;'],
    ['c += a - 1', 'CXXOperatorCallExpr', '1 ;'],
    ['new Caja(a + 1)', 'CXXNewExpr', ') ;'],
    ['delete caja', 'CXXDeleteExpr', 'caja ;'],
    ['throw a * 1.5e-3', 'CXXThrowExpr', '1.5e-3 ;'],
    ["char c = s[0] + 'a'", 'VarDecl', "'a' ;"],
    ['int c = g(1), d = 2', 'VarDecl', '2 ;'],
  ])('«%s» también se sitúa por el final', (codigo, clase, final) => {
    const ultima = final.slice(0, -2);
    const { origen } = programa(`${codigo} ;`, de(clase, codigo, de('DeclRefExpr', ultima)));
    expect(origen('g++', final)).toBe(codigo);
  });

  it('una macro es una sola pieza, con sus argumentos', () => {
    const conMacro = '#define DOBLE(x) ((x) * 2)\nreturn a + DOBLE(b) ;';
    const cuenta = de('BinaryOperator', 'a + DOBLE(b)', de('ParenExpr', 'DOBLE(b)'));
    expect(
      programa(conMacro, de('ReturnStmt', 'return a + DOBLE(b)', cuenta)).origen('g++', 'DOBLE(b)'),
    ).toBe('a + DOBLE(b)');
    const llamada = de('CallExpr', 'g(b)', { ...de('DeclRefExpr', 'g'), nombra: 'funcion' });
    const sinMacro = de('ReturnStmt', 'return a + g(b)', de('BinaryOperator', 'a + g(b)', llamada));
    expect(programa('return a + g(b) ;', sinMacro).origen('g++', 'g(b)', 'llama')).toBe('g(b)');
  });

  it('la variable que esconde un «for» de rango no la ha escrito nadie', () => {
    const escondida = { ...de('VarDecl', ': v', de('DeclRefExpr', 'v')), simbolo: '__range1' };
    const { origen } = programa('for (int e : v) ;', de('CXXForRangeStmt', 'for (int e : v) ;', escondida));
    expect(origen('g++', 'v)')).toBe('v');
  });

  it('lo que hace un constructor antes de su cuerpo está en la última pieza de su cabecera', () => {
    const constructor = de(
      'CXXConstructorDecl',
      'H() : B(1) { }',
      de('CXXConstructExpr', 'B(1)'),
      de('CompoundStmt', '{ }'),
    );
    const { origen } = programa('H() : B(1) { }', { ...constructor, lugar: 0 });
    expect(origen('g++', ') {', 'llama')).toBe('H() : B(1)');
    expect(origen('g++', '}')).toBe('}');
    // Y su entrada, en su nombre.
    expect(origen('g++', 'H()')).toBe('H() : B(1)');
  });
});

describe('GCC', () => {
  it('da el sitio del nombre de la función cuando ha perdido el de una cuenta', () => {
    const codigo = 'int f(int a) { return a ; }';
    const { origen } = programa(codigo, {
      ...de('FunctionDecl', codigo, de('CompoundStmt', '{ return a ; }')),
      lugar: codigo.indexOf('f('),
    });
    expect(origen('gcc', 'f(')).toBeNull();
    expect(origen('g++', 'f(')).toBeNull();
    expect(origen('clang', 'f(')).toBe('int f(int a)');
    expect(origen('gcc', 'int a')).toBe('int f(int a)');
    expect(origen('gcc', '{')).toBe('{');
  });

  it('sitúa los argumentos de una llamada calculada donde empieza la llamada', () => {
    const { origen } = programa(
      'q->f(q->x) ; (*p->f)(p->x) ;',
      de(
        'CallExpr',
        'q->f(q->x)',
        de('MemberExpr', 'q->f', de('DeclRefExpr', 'q')),
        de('MemberExpr', 'q->x'),
      ),
      de(
        'CallExpr',
        '(*p->f)(p->x)',
        de('ParenExpr', '(*p->f)', de('UnaryOperator', '*p->f')),
        de('MemberExpr', 'p->x'),
      ),
    );
    expect(origen('gcc', 'q->f', 'lee')).toBe('q->f(q->x)');
    expect(origen('clang', 'q->f', 'lee')).toBe('q->f');
    expect(origen('gcc', '*p->f', 'lee')).toBe('(*p->f)(p->x)');
    expect(origen('clang', '*p->f', 'lee')).toBe('*p->f');
    // Un argumento que está en su sitio no es a quién se llama.
    expect(origen('gcc', 'x) ; (', 'lee')).toBe('q->x');
  });

  it.each([
    [
      'while',
      de(
        'WhileStmt',
        'while (a - b) c ;',
        de('BinaryOperator', 'a - b', de('DeclRefExpr', 'a')),
        de('DeclRefExpr', 'c'),
      ),
    ],
    [
      'do',
      de(
        'DoStmt',
        'do { } while (a - b)',
        de('CompoundStmt', '{ }'),
        de('BinaryOperator', 'a - b', de('DeclRefExpr', 'a')),
      ),
    ],
    [
      'for',
      de(
        'ForStmt',
        'for (; a - b ;) { }',
        de('', ''),
        de('', ''),
        de('BinaryOperator', 'a - b', de('DeclRefExpr', 'a')),
        de('', ''),
        de('CompoundStmt', '{ }'),
      ),
    ],
  ])('sitúa la vuelta de un «%s» donde empieza su condición', (_, bucle) => {
    const { origen } = programa(bucle.trozo, bucle);
    expect(origen('gcc', 'a - b')).toBe('a - b');
    expect(origen('gcc', 'a - b', 'lee')).toBe('a');
    expect(origen('clang', 'a - b')).toBe('a');
  });
});

describe('Clang', () => {
  it('sitúa en su primera letra convertir el resultado de una cuenta', () => {
    const { origen } = programa(
      'l = a * 3 ; k = g(1) - 1 ; d = m[i] / 2 ;',
      de(
        'ImplicitCastExpr',
        'a * 3',
        de('BinaryOperator', 'a * 3', de('ImplicitCastExpr', 'a', de('DeclRefExpr', 'a'))),
      ),
      de(
        'ImplicitCastExpr',
        'g(1) - 1',
        de('CallExpr', 'g(1)', de('ImplicitCastExpr', 'g', { ...de('DeclRefExpr', 'g'), nombra: 'funcion' })),
      ),
      de('ImplicitCastExpr', 'm[i] / 2', de('ArraySubscriptExpr', 'm[i]', de('DeclRefExpr', 'm'))),
    );
    expect(origen('clang', 'a * 3')).toBe('a * 3');
    expect(origen('clang', 'a * 3', 'lee')).toBe('a');
    expect(origen('clang', 'g(1)')).toBe('g(1) - 1');
    expect(origen('clang', 'g(1)', 'llama')).toBe('g(1)');
    expect(origen('clang', 'm[i]')).toBe('m[i] / 2');
    expect(origen('clang', 'm[i]', 'lee')).toBe('m[i]');
    // GCC pone esa conversión en el operador.
    expect(origen('gcc', 'a * 3')).toBe('a');
  });

  it('nombrar una función no es convertir nada', () => {
    const nombre = de('ImplicitCastExpr', 'g', { ...de('DeclRefExpr', 'g'), nombra: 'funcion' });
    expect(programa('g(1) ;', de('CallExpr', 'g(1)', nombre)).origen('clang', 'g(1)')).toBe('g(1)');
  });

  it('destruye los temporales donde empieza la expresión entera', () => {
    const { origen } = programa(
      'x = usa(C(1)) + y ;',
      de(
        'ExprWithCleanups',
        'x = usa(C(1)) + y',
        de('BinaryOperator', 'x = usa(C(1)) + y', de('DeclRefExpr', 'x')),
      ),
    );
    expect(origen('clang', 'x =', 'destruye')).toBe('x = usa(C(1)) + y');
    expect(origen('clang', 'x =', 'otra')).toBe('x = usa(C(1)) + y');
    expect(origen('clang', 'x =', 'llama')).toBe('x');
    expect(origen('g++', 'x =', 'destruye')).toBe('x');
  });

  it('un operador del programa entre corchetes empieza en lo que hay delante', () => {
    const { origen } = programa(
      'c[a] ;',
      de('CXXOperatorCallExpr', 'c[a]', de('DeclRefExpr', '[a]'), de('DeclRefExpr', 'c')),
    );
    expect(origen('clang', 'c[a]', 'llama')).toBe('c[a]');
    expect(origen('clang', 'c[a]', 'lee')).toBe('c');
  });

  it('sitúa la vuelta de un «do» sin llaves donde empieza lo que repite', () => {
    const repite = (cuerpo: string, clase: string): string | null => {
      const codigo = `do ${cuerpo} while (a) ;`;
      const bucle = de('DoStmt', codigo, de(clase, cuerpo, de('DeclRefExpr', 's')), de('DeclRefExpr', 'a'));
      return programa(codigo, bucle).origen('clang', cuerpo);
    };
    expect(repite('s = 1 ;', 'BinaryOperator')).toBe('do s = 1 ; while (a) ;');
    expect(repite('{ s = 1 ; }', 'CompoundStmt')).toBe('{');
  });
});

describe('lo que ocupa sitio en el programa', () => {
  it('una variable que se llama como su tipo no sale del tipo', () => {
    const { simbolo } = programa(
      'struct contador { int n; } ; struct contador contador = { 7 } ;',
      { ...de('RecordDecl', 'struct contador { int n; }'), simbolo: 'contador' },
      {
        ...de('VarDecl', 'struct contador contador = { 7 }', de('InitListExpr', '{ 7 }')),
        simbolo: 'contador',
      },
    );
    expect(simbolo('contador')).toBe('struct contador contador = { 7 }');
  });

  it('de varias declaraciones de una variable, la que le da su valor', () => {
    const [antes, valor, despues] = ['extern int x ;', 'int x = 5', 'extern int x'];
    const { simbolo } = programa(
      `extern int x ; ${valor} ;`,
      { ...de('VarDecl', despues), simbolo: 'x' },
      { ...de('VarDecl', valor, de('IntegerLiteral', '5')), simbolo: 'x' },
      { ...de('VarDecl', antes), simbolo: 'x' },
    );
    expect(simbolo('x')).toBe(valor);
    const sinValor = programa(
      'extern int x ; int x ;',
      { ...de('VarDecl', despues), simbolo: 'x' },
      { ...de('VarDecl', 'int x ;'), simbolo: 'x' },
    );
    expect(sinValor.simbolo('x')).toBe('int x ;');
  });

  it('un destructor que escribe el compilador sale del nombre de su clase', () => {
    const codigo = 'struct Hija : Base { } ;';
    const lugar = codigo.indexOf('Hija');
    const suyo = {
      ...de('CXXDestructorDecl', 'Hija', de('CompoundStmt', 'Hija')),
      lugar,
      simbolo: '_ZN4HijaD1Ev',
    };
    expect(programa(codigo, suyo).simbolo('_ZN4HijaD2Ev')).toBe('Hija');
  });
});
