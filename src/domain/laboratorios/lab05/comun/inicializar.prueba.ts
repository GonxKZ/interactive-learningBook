/** El tamaño de un array que lo saca de su valor inicial. Cada cifra es la que dan Clang 21 y GCC 15. */
import { describe, expect, it } from 'vitest';
import { analizar } from './analizador.ts';
import type { Lenguaje } from './lexico.ts';
import { entender } from './significado.ts';

function limite(texto: string, lenguaje: Lenguaje = 'c') {
  const { declarados, errores } = entender(analizar(texto, lenguaje));
  expect(errores).toEqual([]);
  const tipo = declarados.at(-1)?.lectura.tipo;
  if (tipo?.clase !== 'array') throw new Error(`«${texto}» no declara un array`);
  return tipo.limite;
}

const P = 'struct P { int a, b; }; ';
const L = 'struct L { int v[2]; char c; }; ';
const U = 'union U { int v[2]; char c; }; ';

describe('cuántos elementos salen del valor inicial', () => {
  it.each([
    ['int a[] = {1, 2, 3};', 3],
    ['int a[] = {1, 2, 3,};', 3],
    ['int a[] = {{1}, 2};', 2],
    ['char a[] = "abc";', 4],
    ['char a[] = {"abc"};', 4],
    ['unsigned char a[] = u8"ñ";', 3],
    ['const char *a[] = {"abc", "d"};', 2],
    ['const char *a[] = {"abc"};', 1],
    ['char a[][4] = {"abc", "d"};', 2],
    ["char a[][4] = {'a', 'b', 'c', 0, \"d\"};", 2],
    // Con índices manda el mayor, y no cuántos hay
    ['int a[] = {[2] = 5};', 3],
    ['int a[] = {[5] = 1, 2};', 7],
    ['int a[] = {1, [5] = 1, [0] = 2, 3};', 6],
    ['int a[] = {[1 + 1] = 5, [0] = 1};', 3],
    ['enum { x, y, z }; int a[] = {[z] = 1, [x] = 2};', 3],
    ['int a[][2] = {[1][0] = 5};', 2],
    ['int a[][2] = {[1][0] = 5, [0] = {1, 2}};', 2],
    [`${P}struct P a[] = {[1].b = 5};`, 2],
    // Sin sus llaves, cada elemento se queda con los valores que le caben
    ['int a[][3] = {1, 2, 3, 4};', 2],
    ['int a[][3] = {1, 2, 3};', 1],
    ['int a[][3] = {{1}, {2}};', 2],
    ['int a[][3] = {{1}, 2, 3, 4, 5};', 3],
    ['int a[][2][2] = {1, 2, 3, 4, 5};', 2],
    ['int a[][2][2] = {{1, 2}, 3, 4, 5};', 2],
    [`${P}struct P a[] = {1, 2, 3};`, 2],
    [`${P}struct P a[] = {{1, 2}, 3, 4};`, 2],
    [`${P}struct P a[] = {{1}, {2}, {3}};`, 3],
    [`${P}extern struct P p; struct P a[] = {p, 1, 2};`, 2],
    [`${P}extern int n; struct P a[] = {n, -n, n + 1};`, 2],
    [`${P}struct P a[][2] = {1, 2, 3, 4, 5};`, 2],
    [`${L}struct L a[] = {1, 2, 3, 4};`, 2],
    [`${L}struct L a[] = {{1, 2}, 3, 4};`, 2],
    [`${U}union U a[] = {1, 2, 3};`, 2],
    [`${P}struct P a[] = {[1] = 1, 2, 3};`, 3],
  ])('%s', (texto, cuantos) => {
    expect(limite(texto)).toBe(cuantos);
  });

  it.each([
    ['int a[](1, 2, 3);', 3],
    ['char a[]("abc");', 4],
    ['int a[]{1, 2};', 2],
    ['std::string a[] = {"x", "y"};', 2],
    ['struct T { T(int); }; T a[] = {1, 2, 3};', 3],
    ['class T { int n, m; public: T(int); }; T a[] = {1, 2};', 2],
    ['struct T { int n, m; void f(); }; T a[] = {1, 2, 3};', 2],
    ['enum class E { x }; E a[] = {E::x, E::x};', 2],
    ['wchar_t a[] = L"ab";', 3],
  ])('en C++, %s', (texto, cuantos) => {
    expect(limite(texto, 'cpp')).toBe(cuantos);
  });

  it.each([
    // Una llamada puede devolver un `P` entero o el `int` de su primer dato
    [`${P}struct P a[] = {f(), 1, 2};`, 'c'],
    // El 3 sigue por dentro del elemento, detrás de `a`
    [`${P}struct P a[] = {[1].a = 1, 3};`, 'c'],
    ['int a[] = {[x] = 1};', 'c'],
    ['int a[] = {.x = 1};', 'c'],
    ['struct T { struct { int x; }; int y; }; struct T a[] = {1, 2, 3};', 'c'],
    ['template <class... T> void f(int n = 0); int a[] = {1, x...};', 'cpp'],
    ['struct B { int n; }; struct T : B { int m; }; T a[] = {1, 2, 3};', 'cpp'],
    ['std::array<int, 2> a[] = {1, 2, 3};', 'cpp'],
  ] as const)('si no se puede saber, no da ninguno: %s', (texto, lenguaje) => {
    const { declarados } = entender(analizar(texto, lenguaje));
    expect(declarados.at(-1)?.lectura.tipo).toMatchObject({ clase: 'array', limite: null });
  });

  it('unas llaves vacías no dan ningún tamaño', () => {
    for (const lenguaje of ['c', 'cpp'] as const) {
      expect(entender(analizar('int a[] = {};', lenguaje)).errores.map(({ mensaje }) => mensaje)).toEqual([
        'Unas llaves vacías no tienen nada que contar, y el array tampoco dice cuántos elementos tiene.',
      ]);
    }
    expect(limite('int a[2] = {};')).toBe(2);
  });
});
