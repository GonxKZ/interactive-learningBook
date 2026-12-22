import { describe, expect, it } from 'vitest';
import { analizar } from './analizador.ts';
import { fraseDe, textoDe } from './frase.ts';
import type { Lenguaje } from './lexico.ts';
import { entender } from './significado.ts';

/** Todas las frases de un texto, una por nombre declarado. */
function frases(texto: string, lenguaje: Lenguaje = 'cpp'): string[] {
  const analisis = analizar(texto, lenguaje);
  return entender(analisis).declarados.map((declarado) => textoDe(fraseDe(declarado, analisis)));
}

it('los números largos se escriben como en el resto del libro', () => {
  expect(frases('extern int a[1000], b[0x186A0];')).toEqual([
    '`a` es un array de 1000 `int`',
    '`b` es un array de 100\u202F000 `int`',
  ]);
});

describe('lo que un alias no deja ver', () => {
  it.each([
    // Un alias que esconde el puntero en el que se convierte un parámetro
    [
      'typedef int A[3]; void f(const A x);',
      '`f` es una función que recibe un `const A`, que como parámetro pasa a ser un puntero a `const int`, y no devuelve nada',
    ],
    [
      'typedef int A[3][4]; void f(int, A);',
      '`f` es una función que recibe un `int` y un `A`, que como parámetro pasa a ser un puntero a `int[4]`, y no devuelve nada',
    ],
    [
      'typedef int F(int); F *f(F, F *);',
      '`f` es una función que recibe un `F`, que como parámetro pasa a ser un puntero a esa función, y un puntero a `F`, y devuelve un puntero a `F`',
    ],
    ['typedef int A[3]; void f(A *x);', '`f` es una función que recibe un puntero a `A` y no devuelve nada'],
    ['typedef int A[3]; extern A x;', '`x` es un `A`'],
    // Dos referencias que se juntan por un alias
    [
      'using R = int&; extern R&& r;',
      '`r` es una referencia a rvalue (`&&`) a `R`, y como `R` ya es una referencia (`&`), las dos se quedan en una: `int &`',
    ],
    [
      'using R = int&&; extern R&& r;',
      '`r` es una referencia a rvalue (`&&`) a `R`, y como `R` ya es una referencia (`&&`), las dos se quedan en una: `int &&`',
    ],
    [
      'using R = int&&; void f(const R&, int);',
      '`f` es una función que recibe una referencia (`&`) a `const R`, y como `R` ya es una referencia (`&&`), las dos se quedan en una: `int &`, y un `int`, y no devuelve nada',
    ],
    [
      'using R = int&; extern const R r;',
      '`r` es un `const R`, y ese `const` no hace nada, porque `R` es una referencia',
    ],
  ])('%s', (texto, frase) => {
    expect(frases(texto).at(-1)).toBe(frase);
  });
});

describe('la frase de una declaración', () => {
  it.each([
    ['int x;', '`x` es un `int`'],
    ['int* const p = 0;', '`p` es un puntero constante a `int`'],
    ['extern int a[2][3];', '`a` es un array de 2 arrays de 3 `int`'],
    ['extern int a[];', '`a` es un array (sin decir de cuántos) de `int`'],
    ['extern int (&r)[4];', '`r` es una referencia (`&`) a un array de 4 `int`'],
    ['int&& f();', '`f` es una función que no recibe nada y devuelve una referencia a rvalue (`&&`) a `int`'],
    [
      'void f(int, ...);',
      '`f` es una función que recibe un `int` y los argumentos que se quieran (`...`), y no devuelve nada',
    ],
    ['using F = int();', '`F` nombra el tipo función que no recibe nada y devuelve un `int`'],
    ['typedef int A[3];', '`A` nombra el tipo array de 3 `int`'],
    ['extern int a[1];', '`a` es un array de 1 `int`'],
    ['extern int* a[1];', '`a` es un array de 1 puntero a `int`'],
    ['extern int a[1][3];', '`a` es un array de 1 array de 3 `int`'],
    ['extern int* volatile* p[2];', '`p` es un array de 2 punteros a punteros volátiles a `int`'],
    ['void (*t[3])();', '`t` es un array de 3 punteros a funciones que no reciben nada y no devuelven nada'],
    ['auto f() -> void;', '`f` es una función que no recibe nada y no devuelve nada'],
    ['auto f(int) -> int*;', '`f` es una función que recibe un `int` y devuelve un puntero a `int`'],
    ['const auto&& x = 1;', '`x` es una referencia a rvalue (`&&`) a algo de tipo deducido (`const auto`)'],
    [
      'template <class T> void f(const T&&);',
      '`f` es una función que recibe una referencia a rvalue (`&&`) a `const T` y no devuelve nada',
    ],
    [
      'void f(int, void g(int), int);',
      '`f` es una función que recibe un `int`, un puntero (escrito como función) a una función que recibe un `int` y no devuelve nada, y un `int`, y no devuelve nada',
    ],
  ])('%s', (texto, frase) => {
    expect(frases(texto)).toEqual([frase]);
  });

  it('un alias de `void` se dice con su nombre', () => {
    expect(frases('using V = void; V f();').at(-1)).toBe(
      '`f` es una función que no recibe nada y devuelve un `V`',
    );
  });

  it.each([
    ['constexpr int n = 1;', '`n` es un `int`, y `n` es constante por ser `constexpr`'],
    ['constexpr int b[2] = {1, 2};', '`b` es un array de 2 `int`, y `b` es constante por ser `constexpr`'],
    ['constexpr const int b[2] = {1, 2};', '`b` es un array de 2 `const int`'],
    ['constexpr int* p = nullptr;', '`p` es un puntero a `int`, y `p` es constante por ser `constexpr`'],
    ['constexpr int* const p = nullptr;', '`p` es un puntero constante a `int`'],
  ])('dice que `constexpr` hace constante lo que no lo lleva escrito: %s', (texto, frase) => {
    expect(frases(texto)).toEqual([frase]);
  });

  it('en plural concuerda todo lo que promete una función', () => {
    const de = (firma: string) =>
      frases(`struct S; extern int (S::*h[2])() ${firma};`)[0]?.split('que no reciben nada')[1];
    expect(de('const && noexcept')).toBe(
      ', no modifican su objeto (`const`), solo se llaman sobre un rvalue (`&&`), prometen no lanzar excepciones (`noexcept`) y devuelven un `int`',
    );
    expect(de('volatile noexcept(sizeof(int) == 4)')).toBe(
      ', admiten objetos `volatile`, no lanzan excepciones si se cumple su `noexcept(sizeof(int) == 4)` y devuelven un `int`',
    );
  });

  it('lo que promete un constructor va al final', () => {
    expect(frases('struct S { S(const S&) noexcept; S(int, int) noexcept; };')).toEqual([
      '`S` es un constructor que recibe una referencia (`&`) a `const S` y promete no lanzar excepciones (`noexcept`)',
      '`S` es un constructor que recibe un `int` y un `int`, y promete no lanzar excepciones (`noexcept`)',
    ]);
  });

  it('cuenta lo que hace cada miembro de una clase', () => {
    expect(
      frases(
        'struct S { S(int); ~S(); static int s; virtual void f() const & noexcept; int g() = delete; mutable int* p; S& operator=(const S&); };',
      ),
    ).toMatchInlineSnapshot(`
      [
        "\`S\` es un constructor que recibe un \`int\`",
        "\`~S\` es el destructor",
        "\`s\` es un \`int\`",
        "\`f\` es una función miembro que no recibe nada, no modifica su objeto (\`const\`), solo se llama sobre un lvalue (\`&\`), promete no lanzar excepciones (\`noexcept\`) y no devuelve nada",
        "\`g\` es una función miembro que no recibe nada y devuelve un \`int\`",
        "\`p\` es un puntero a \`int\`",
        "\`operator=\` es una función miembro que recibe una referencia (\`&\`) a \`const S\` y devuelve una referencia (\`&\`) a \`S\`",
      ]
    `);
  });

  it('cuenta las plantillas, los paquetes, los marcadores y el parámetro `this`', () => {
    expect(
      frases(
        `template <class T, class... Ts> void f(T&& x, const T& y, Ts&&... resto);
         template <class T> concept Vale = sizeof(T) > 1;
         auto g(Vale auto x) -> decltype(x);
         struct C { template <class Yo> int& valor(this Yo&& yo, int i); };
         auto&& r = 3;
         decltype(auto) h();`,
      ),
    ).toMatchInlineSnapshot(`
      [
        "\`f\` es una función que recibe una referencia de reenvío (\`&&\`) a \`T\`, una referencia (\`&\`) a \`const T\` y un paquete de parámetros, cada uno una referencia de reenvío (\`&&\`) a \`Ts\`, y no devuelve nada",
        "\`g\` es una función que recibe algo de tipo deducido (\`Vale auto\`) y devuelve un \`decltype(x)\`",
        "\`valor\` es una función miembro que recibe su objeto como una referencia de reenvío (\`&&\`) a \`Yo\` y un \`int\`, y devuelve una referencia (\`&\`) a \`int\`",
        "\`r\` es una referencia de reenvío (\`&&\`) a algo de tipo deducido (\`auto\`)",
        "\`h\` es una función que no recibe nada y devuelve algo de tipo deducido (\`decltype(auto)\`)",
      ]
    `);
  });

  it('los calificadores de C concuerdan', () => {
    expect(
      frases('extern int *restrict *_Atomic p[2]; extern int *restrict q; extern int *_Atomic r;', 'c'),
    ).toEqual([
      '`p` es un array de 2 punteros atómicos a punteros `restrict` a `int`',
      '`q` es un puntero `restrict` a `int`',
      '`r` es un puntero atómico a `int`',
    ]);
  });

  it('cuenta lo que solo existe en C', () => {
    expect(
      frases(
        `int f();
         void g(int n, int v[static 3], int w[const n], int (*z)[*]);
         extern char *restrict s;
         struct S { int n; };
         struct S f2(const struct S *p);`,
        'c',
      ),
    ).toMatchInlineSnapshot(`
      [
        "\`f\` es una función que no recibe nada y devuelve un \`int\`",
        "\`g\` es una función que recibe un \`int\`, un puntero (escrito \`[static 3]\`) a \`int\`, un puntero constante (escrito \`[const n]\`) a \`int\` y un puntero a un array de tamaño variable (\`[*]\`) de \`int\`, y no devuelve nada",
        "\`s\` es un puntero \`restrict\` a \`char\`",
        "\`n\` es un \`int\`",
        "\`f2\` es una función que recibe un puntero a \`const struct S\` y devuelve un \`struct S\`",
      ]
    `);
  });

  it('cuenta varios nombres, valores iniciales y arrays que miden lo que su valor', () => {
    expect(
      frases(
        `int a = 1, *b = &a, c[] = {1, 2, 3}, (*d)(int, char*) = nullptr;
         const char texto[] = "hola";
         typedef unsigned long int Bytes, *PBytes;
         extern const volatile Bytes registro;
         int (*(*tabla[2])(double))[5];
         enum E { rojo }; extern enum E e;
         extern thread_local int hilo;`,
      ),
    ).toMatchInlineSnapshot(`
      [
        "\`a\` es un \`int\`",
        "\`b\` es un puntero a \`int\`",
        "\`c\` es un array (tan largo como su valor inicial) de \`int\`",
        "\`d\` es un puntero a una función que recibe un \`int\` y un puntero a \`char\`, y devuelve un \`int\`",
        "\`texto\` es un array (tan largo como su valor inicial) de \`const char\`",
        "\`Bytes\` nombra el tipo \`unsigned long\`",
        "\`PBytes\` nombra el tipo puntero a \`unsigned long\`",
        "\`registro\` es un \`const volatile Bytes\`",
        "\`tabla\` es un array de 2 punteros a funciones que reciben un \`double\` y devuelven un puntero a un array de 5 \`int\`",
        "\`e\` es un \`E\`",
        "\`hilo\` es un \`int\`",
      ]
    `);
  });

  it('cada palabra sabe de qué nodo sale y en qué paso se dice', () => {
    const analisis = analizar('int *f(char);', 'cpp');
    const [declarado] = entender(analisis).declarados;
    const fragmentos = declarado === undefined ? [] : fraseDe(declarado, analisis);
    expect(
      fragmentos.map(({ texto, nodo, paso, orden }) => {
        const { desde = 0, hasta = 0 } = analisis.nodos[nodo] ?? {};
        return `${orden} · paso ${paso} · «${texto}» · ${analisis.texto.slice(desde, hasta)}`;
      }),
    ).toMatchInlineSnapshot(`
      [
        "0 · paso 2 · «\`f\` es » · f",
        "1 · paso 3 · «una función que » · f(char)",
        "1 · paso 3 · «recibe » · f(char)",
        "1 · paso 6 · «un \`char\`» · char",
        "1 · paso 7 · « y devuelve » · f(char)",
        "2 · paso 8 · «un puntero a » · *f(char)",
        "3 · paso 9 · «\`int\`» · *f(char)",
      ]
    `);
  });
});
