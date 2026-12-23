/** Las palabras que en este lenguaje no significan nada: se dice de dónde son, y no que falta un `;`. */
import { describe, expect, it } from 'vitest';
import { analizar } from './analizador.ts';
import { consejoDe } from './consejos.ts';
import type { Lenguaje } from './lexico.ts';

const errores = (texto: string, lenguaje: Lenguaje): string[] =>
  analizar(texto, lenguaje).errores.map(
    ({ desde, hasta, mensaje }) => `«${texto.slice(desde, hasta)}» ${mensaje}`,
  );

describe('en C, lo que es de C++', () => {
  it.each([
    ['class C { };', '«class» `class` es de C++. En C se escribe `struct`'],
    ['namespace n { int x; }', '«namespace» `namespace` es de C++. En C no hay nada que haga lo mismo.'],
    ['decltype(x) y;', '«decltype» `decltype` es de C++. En C se escribe `typeof`.'],
    ['virtual int f(void);', '«virtual» `virtual` es de C++. En C no hay nada que haga lo mismo.'],
    ['string s;', '«string» C no tiene ningún tipo `string`.'],
    ['void f(string s);', '«string» C no tiene ningún tipo `string`.'],
    ['void f(int a, string s);', '«string» C no tiene ningún tipo `string`.'],
    ['int f(this int a);', '«this» `this` es de C++.'],
    ['void f(void) const;', '«const» `const` detrás de los parámetros es de C++. Habla del objeto'],
    ['void f(int) noexcept;', '«noexcept» `noexcept` es de C++. En C no hay excepciones'],
    ['int f(int) -> int;', '«->» El retorno final (`->`) es de C++.'],
    ['int f(int...);', '«...» En C, delante de `...` va una coma'],
    ['void f(particula p);', '«particula» `particula` no está declarado. Si es una estructura'],
    ['struct particula; void f(particula *p);', '«particula» `particula` a secas no es un tipo.'],
    ['struct S { int n; }; int S::*p;', '«::» `::` es de C++.'],
    ['int operator+(int, int);', '`operator` es de C++.'],
    ['int x(3);', '«(» En C, los paréntesis que van detrás del nombre solo llevan parámetros.'],
    ['int x{3};', '«{» En C el valor inicial va detrás de un `=`, también cuando son unas llaves.'],
    [
      'int a[] = {[0 ... 3] = 1};',
      '«...» Dar el mismo valor a varios elementos con `...` no está en la norma',
    ],
  ])('%s', (texto, dice) => {
    const suyos = errores(texto, 'c');
    expect(suyos).toHaveLength(1);
    expect(suyos[0]).toContain(dice);
  });

  it('si el programa la declara, es un nombre como otro', () => {
    expect(errores('int class = 3; typedef int string; string s; int *this = &class;', 'c')).toEqual([]);
    expect(errores('typedef int virtual; virtual f(virtual);', 'c')).toEqual([]);
  });
});

describe('en C++, lo que es de C', () => {
  it.each([
    ['_Atomic int x;', '«_Atomic» `_Atomic` es de C. En C++ se usa `std::atomic<int>`.'],
    ['int *restrict p;', '«restrict» `restrict` es de C. En C++ no hay nada que haga lo mismo.'],
    ['restrict int *p;', '«restrict» `restrict` es de C. En C++ no hay nada que haga lo mismo.'],
    ['typeof(int) x;', '«typeof» `typeof` es de C. En C++ se escribe `decltype`.'],
    ['void f(_Bool b);', '`_Bool` es de C. En C++ se escribe `bool`.'],
    ['string s;', '«string» `string` no está declarado. El de la biblioteca se llama `std::string`.'],
    ['vector<int> v;', '«vector» `vector` no está declarado. El de la biblioteca se llama `std::vector`.'],
  ])('%s', (texto, dice) => {
    const suyos = errores(texto, 'cpp');
    expect(suyos).toHaveLength(1);
    expect(suyos[0]).toContain(dice);
  });
});

describe('lo que añaden los compiladores', () => {
  it('dice cuál es el de la norma y si es de este lenguaje', () => {
    expect(errores('int *__restrict p;', 'cpp')).toEqual([
      '«__restrict» `__restrict` no está en la norma: lo añaden los compiladores. Lo que sí está es `restrict`, y solo en C.',
    ]);
    expect(errores('int *__restrict p;', 'c')).toEqual([
      '«__restrict» `__restrict` no está en la norma: lo añaden los compiladores. Lo que sí está es `restrict`.',
    ]);
    expect(errores('__inline int f(int);', 'cpp')).toEqual([
      '«__inline» `__inline` no está en la norma: lo añaden los compiladores. Lo que sí está es `inline`.',
    ]);
  });

  it('de una palabra cualquiera no dice nada', () => {
    expect(['particula', 'int', 'wchar_t', 'char8_t'].map((una) => consejoDe(una, 'c'))).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });
});

describe('la causa y el sitio de otras erratas corrientes', () => {
  it.each([
    ['int[3] a;', '«[» Aquí falta el nombre que se declara. Los corchetes van detrás de él'],
    ['unsigned x, long y;', '«long» Detrás de la `,` va otro nombre'],
    ['int f(, int);', '«,» Delante de esta `,` falta un parámetro.'],
    ['int a : 3;', '«:» Los campos de bits, como `int a : 3;`, solo van dentro'],
    ['Caja<int> c;', '«Caja» `Caja` no está declarado. Se lee como una plantilla'],
    ['n::Caja<int, n::Caja<int>> *c;', '«n» `n::Caja` no está declarado.'],
    ['std::unordered_set<int> s;', '«std» Esta mesa no conoce `std::unordered_set`'],
    ['void f(Caja c);', '«Caja» `Caja` no está declarado. Se lee como un tipo'],
    ['void f(Caja<int> c);', '«Caja» `Caja` no está declarado.'],
    ['struct x {}; int x; x y;', '«y» `x` es el nombre de una variable o de una función, y no un tipo'],
  ])('%s', (texto, dice) => {
    const suyos = errores(texto, 'cpp');
    expect(suyos).toHaveLength(1);
    expect(suyos[0]).toContain(dice);
  });

  it('una comparación con un nombre sin declarar no se toma por una plantilla', () => {
    expect(errores('a < b;', 'cpp')).toEqual([]);
    expect(errores('a < b > 3;', 'cpp')).toEqual([]);
  });

  it('de lo que hay en un espacio de nombres sin leer no dice que no esté', () => {
    expect(
      errores('namespace n { struct S; } n::S *p; m::S *q;', 'cpp').map((uno) => uno.slice(0, 22)),
    ).toEqual(['«namespace» `namespace`', '«m::S» `m::S` no está '].map((uno) => uno.slice(0, 22)));
  });
});
