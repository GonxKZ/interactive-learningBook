import { describe, expect, it } from 'vitest';
import { ejecutar } from './programa.ts';
import type { Ejecucion, Modo, Suceso } from './programa.ts';

/** Un suceso en pocas letras: «1=5» nace de un número, «2<-1» copia, «2<~1» mueve, «x2» muere. */
function corto(suceso: Suceso): string {
  switch (suceso.clase) {
    case 'nace':
      if (suceso.como === 'valor') return `${suceso.objeto.numero}=${suceso.valor}`;
      return `${suceso.objeto.numero}${suceso.como === 'copia' ? '<-' : '<~'}${suceso.desde ?? ''}`;
    case 'asigna':
      if (suceso.como === 'valor') return `${suceso.objeto}:=${suceso.valor}`;
      return `${suceso.objeto}:${suceso.como === 'copia' ? '<-' : '<~'}${suceso.desde ?? ''}`;
    case 'liga':
      return `${suceso.nombre}@${suceso.objeto}${suceso.aUnDato ? '.n' : ''}${suceso.alarga ? '+' : ''}`;
    case 'permiso':
      return `move(${suceso.objeto})`;
    case 'muere':
      return `x${suceso.objeto}${suceso.porque === 'bloque' ? '}' : suceso.porque === 'expresion' ? ';' : ''}`;
    case 'indefinido':
      return `!${suceso.objeto}`;
    case 'desborda':
      return 'desborda';
  }
}
const contar = ({ sucesos }: Ejecucion): string => sucesos.map(corto).join(' ');
const historia = (lineas: string, modo: Modo = 'cpp23'): string => {
  const ejecucion = ejecutar(lineas, modo);
  expect(ejecucion.fallo).toBeNull();
  return contar(ejecucion);
};

describe('lo que nace y lo que muere', () => {
  it.each([
    ['T a = crear();', '1=1 x1}'],
    ['T a = T(T(crear()));', '1=1 x1}'],
    ['T a = 5;\nT b = a;', '1=5 2<-1 x2} x1}'],
    ['T a(5);\nT b = std::move(a);', '1=5 move(1) 2<~1 x2} x1}'],
    ['const T a(5);\nT b = std::move(a);', '1=5 move(1) 2<-1 x2} x1}'],
    ['T a(5);\nstd::move(a);', '1=5 move(1) x1}'],
    ['T a = nueva();', '1=2 x1}'],
    ['T a = conMove();', '1=3 2<~1 x1 x2}'],
    ['crear();', '1=1 x1;'],
    ['T(5);', '1=5 x1;'],
    ['(crear(), T(5));', '1=1 2=5 x2; x1;'],
    ['T a(1);\na = crear();', '1=1 2=1 1:<~2 x2; x1}'],
    ['T a(1);\na = 7;', '1=1 2=7 1:<~2 x2; x1}'],
    ['T a(1);\na = a;', '1=1 1:<-1 x1}'],
  ])('%s', (lineas, esperada) => {
    expect(historia(lineas)).toBe(esperada);
  });

  it('de un número que se liga a una `const T&` nace primero un `T`', () => {
    expect(historia('T a = laMisma(5);')).toBe('1=5 2<-1 x1; x2}');
    expect(historia('int n = mirar(laMisma(5));')).toBe('1=5 2=5 x1; x2}');
    expect(historia('T a(1);\na = (const T&)6;')).toBe('1=1 2=6 1:<-2 x2; x1}');
    expect(historia('const T& r = laMisma(5);')).toBe('1=5 r@1 x1;');
    expect(historia('int&& r = std::move(5);')).toBe('1=5 move(1) r@1 x1;');
  });

  it('una cuenta que se sale de un `int` corta la historia', () => {
    expect(historia('int n = 2147483647 + 1;')).toBe('desborda');
    expect(historia('int n = -2147483647 - 1;')).toBe('1=-2147483648 x1}');
    expect(historia('int n = 2147483647;\n++n;')).toBe('1=2147483647 desborda');
    expect(historia('int n = 2147483647;\nn += 1;')).toBe('1=2147483647 desborda');
    expect(historia('int n = 2147483647;\nn++;')).toBe('1=2147483647 desborda');
    expect(historia('int n = -2147483647 - 1;\nint m = -n;')).toBe('1=-2147483648 desborda');
  });

  it('entre llaves, un número construye el objeto sin pasar por un temporal', () => {
    expect(historia('T a = {5};', 'cpp14-sin-elidir')).toBe('1=5 x1}');
    expect(historia('T a = 5;', 'cpp14-sin-elidir')).toBe('1=5 2<~1 x1; x2}');
  });

  it.each([
    ['auto a = crear();', '1=1 x1}'],
    ['T a(1);\nauto b = a;', '1=1 2<-1 x2} x1}'],
    ['T a(1);\nauto& b = a;', '1=1 b@1 x1}'],
    ['const T a(1);\nauto& b = a;\nT c = std::move(b);', '1=1 b@1 move(1) 2<-1 x2} x1}'],
    ['T a(1);\nconst auto& b = a;', '1=1 b@1 x1}'],
    ['T a(1);\nauto&& b = a;', '1=1 b@1 x1}'],
    ['auto&& b = crear();', '1=1 b@1+ x1}'],
    ['T a(1);\ndecltype(auto) b = (a);', '1=1 b@1 x1}'],
    ['T a(1);\ndecltype(auto) b = a;', '1=1 2<-1 x2} x1}'],
    ['const int n = 3;\nauto m = n;\n++m;', '1=3 2=3 2:=4 x2} x1}'],
    ['T a(5);\ndecltype(std::move(a)) r = std::move(a);', '1=5 move(1) r@1 x1}'],
    ['int x = 1;\ndecltype(x + 1) y = x;', '1=1 2=1 x2} x1}'],
    ['T a(5);\ndecltype(a.n) k = 1;', '1=5 2=1 x2} x1}'],
    ['decltype(crear()) b = crear();', '1=1 x1}'],
    ['T a(5);\nauto b = a;\ndecltype(b) c = std::move(b);', '1=5 2<-1 move(2) 3<~2 x3} x2} x1}'],
    ['auto a{5};', '1=5 x1}'],
  ])('%s: el tipo se deduce de lo que se le da', (lineas, esperada) => {
    expect(historia(lineas)).toBe(esperada);
  });

  it('un parámetro muere con los temporales, al acabar la expresión', () => {
    expect(historia('int n = guardar(vuelta(crear()));')).toBe('1=1 2<~1 3=1 x2; x1; x3}');
  });

  it('un temporal vive lo que la referencia que se liga a él directamente', () => {
    expect(historia('const T& r = crear();')).toBe('1=1 r@1+ x1}');
    expect(historia('T&& r = T(4);')).toBe('1=4 r@1+ x1}');
    expect(historia('const int& r = crear().n;')).toBe('1=1 r@1.n+ x1}');
    expect(historia('const T& r = 5;')).toBe('1=5 r@1+ x1}');
    expect(historia('const T& r = laMisma(crear());')).toBe('1=1 r@1 x1;');
    expect(historia('T&& r = std::move(crear());')).toBe('1=1 move(1) r@1 x1;');
  });

  it('usar un objeto muerto corta la historia', () => {
    const { sucesos, fallo } = ejecutar('T&& r = std::move(crear());\nint n = r.n;\nT a(1);', 'cpp23');
    expect(fallo).toBeNull();
    expect(sucesos.at(-1)).toEqual({ clase: 'indefinido', objeto: 1, linea: 2 });
  });

  it('una referencia escribe en el objeto que tiene detrás', () => {
    const { sucesos, numeros } = ejecutar('int n = 1;\nint x = 7;\nint& r = n;\nr = x;\n++r;', 'cpp23');
    expect(contar({ sucesos, numeros, fallo: null })).toBe('1=1 2=7 r@1 1:=7 1:=8 x2} x1}');
    expect([...numeros]).toEqual([
      ['n', 8],
      ['x', 7],
      ['r', 8],
    ]);
  });
});

describe('las tres maneras de compilar', () => {
  it('C++17 quitó unas copias, y otras solo se las ahorra el compilador', () => {
    const lineas = 'T a = nueva();';
    expect(historia(lineas, 'cpp23')).toBe('1=2 x1}');
    expect(historia(lineas, 'cpp23-sin-elidir')).toBe('1=2 2<~1 x1 x2}');
    expect(historia(lineas, 'cpp14-sin-elidir')).toBe('1=2 2<~1 x1 3<~2 x2; x3}');
  });

  it('en C++14, `T a = 5;` pasaba por un temporal y `T a(5);`, no', () => {
    expect(historia('T a = 5;', 'cpp14-sin-elidir')).toBe('1=5 2<~1 x1; x2}');
    expect(historia('T a(5);', 'cpp14-sin-elidir')).toBe('1=5 x1}');
  });
});

describe('lo que no se ejecuta', () => {
  it.each([
    ['T& r = crear();', 1, '[dcl.init.ref] ¶5'],
    ['T a(1);\nT&& r = a;', 2, '[dcl.init.ref] ¶5'],
    ['const T a(1);\na = crear();', 2, null],
    ['T a(1);\nT a(2);', 2, '[basic.scope.scope] ¶5'],
  ])('`%s` no compila, y no llega a pasar nada', (lineas, linea, regla) => {
    const { sucesos, fallo } = ejecutar(lineas, 'cpp23');
    expect(sucesos).toEqual([]);
    expect(fallo).toMatchObject({ clase: 'error', linea });
    if (regla !== null) expect(fallo?.regla).toBe(regla);
  });

  it('`std::as_const` llegó con C++17', () => {
    const lineas = 'T a(1);\nT b = std::as_const(a);';
    expect(historia(lineas)).toBe('1=1 2<-1 x2} x1}');
    expect(ejecutar(lineas, 'cpp14-sin-elidir').fallo).toEqual({
      clase: 'error',
      mensaje: '`std::as_const` llegó con C++17, y aquí se compila con C++14.',
      regla: null,
      linea: 2,
    });
  });

  it('un error después de usar un objeto muerto sigue siendo un error', () => {
    const { fallo } = ejecutar('T&& r = std::move(crear());\nint n = r.n;\nT& c = crear();', 'cpp23');
    expect(fallo).toMatchObject({ clase: 'error', linea: 3 });
  });

  it.each([
    ['T a;', 'Dale un valor a `a`, como en `T a = crear();`.'],
    ['T a();', 'Esto no crea ningún objeto: declara una función llamada `a`.'],
    [
      'int n = mirar(crear()) + mirar(crear());',
      'La norma no dice qué lado se calcula antes, y aquí importa. Sepáralo en dos líneas.',
    ],
    [
      'static T a(5);',
      'Con `static`, `a` no muere al cerrar la llave, y esta mesa solo cuenta lo que vive en el bloque.',
    ],
    [
      'thread_local T a(5);',
      'Con `thread_local`, `a` no muere al cerrar la llave, y esta mesa solo cuenta lo que vive en el bloque.',
    ],
    [
      'auto* p = 5;',
      'El tipo de `p` lo deduce el compilador, y de esa forma lo cuenta la mesa de la deducción.',
    ],
    [
      'auto a = {5};',
      'Con `=` y llaves, `auto` deduce una lista, una `std::initializer_list`, aunque dentro haya una sola cosa. Eso lo cuenta la mesa de la deducción.',
    ],
    ['decltype(crear().m) k = 1;', 'El tipo de `k` sale de un `decltype` que esta mesa no sabe calcular.'],
  ])('`%s` se queda fuera de la mesa, y se dice por qué', (lineas, mensaje) => {
    expect(ejecutar(lineas, 'cpp23').fallo).toMatchObject({ clase: 'limite', mensaje, linea: 1 });
  });
});
