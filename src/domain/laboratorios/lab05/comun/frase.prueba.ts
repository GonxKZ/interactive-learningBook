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
  ])('%s', (texto, frase) => {
    expect(frases(texto)).toEqual([frase]);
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
