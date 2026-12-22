/** Las piezas de las demás actividades: lo que se enseña al tocarlas y las que no existen. */
import { describe, expect, it } from 'vitest';
import { cifrasDe } from './analizar.ts';
import { objetosDelTexto } from './asignar.ts';
import { estudiar } from './estudio.ts';
import { codigo } from './modelo.ts';
import type { Lenguaje } from '../comun/lexico.ts';
import type { Estado } from './modelo.ts';
import { motorDeDeclaraciones as motor } from './motor.ts';
import { piezasQuitables, tipoDelTexto } from './quitar.ts';

const analizando = (texto: string, pasos = 0): Estado => ({
  actividad: 'analizar',
  lenguaje: 'cpp',
  texto,
  pasos,
});
const leido = (texto: string): Estado => motor.reducir(analizando(texto), { tipo: 'terminar' }).estado;
const final = (texto: string): string => {
  const [suceso] = motor.reducir(analizando(texto), { tipo: 'terminar' }).sucesos;
  return suceso === undefined ? '' : motor.narrar(suceso).texto;
};

describe('analizar', () => {
  it('cuenta cómo ha acabado', () => {
    expect(final('int a;')).toBe('Leído entero. `a` es un `int`.');
    expect(final(';')).toBe('Ha leído el texto entero y no declara ningún nombre.');
    expect(final('extern int &a[3];')).toMatch(/^Ha llegado al final con un error\. /u);
    expect(final('extern int &a[3]; extern int &b[3];')).toMatch(/^Ha llegado al final con 2 errores\. /u);
  });

  it('lo que no existe no se examina', () => {
    const estado = leido('int a; int b;');
    const ultimo = motor.piezas(estado).findLast((id) => id.startsWith('simbolo-'));
    const elDelFinal = `simbolo-${Number(ultimo?.slice('simbolo-'.length)) + 1}`;
    for (const id of [
      'simbolo-99',
      elDelFinal,
      'nodo-1/trozo-1',
      'otro-simbolo-1',
      'simbolo-1x',
      'frase-9',
      'error-1',
    ])
      expect(motor.examinar(estado, id), id).toBeNull();
    expect(motor.examinar(analizando('int a;'), 'frase-1')).toBeNull();
  });

  it('un error señala su sitio, y al final del texto si no tiene letras', () => {
    const estado = leido('extern int &a[3]; int');
    const errores = motor.piezas(estado).filter((id) => id.startsWith('error-'));
    expect(errores).toEqual(['error-1', 'error-2']);
    expect(errores.map((id) => motor.examinar(estado, id)?.id)).toEqual(errores);
    expect(errores.map((id) => motor.examinar(estado, id)?.valor)).toMatchInlineSnapshot(`
      [
        "En \`[3]\`",
        "Al final del texto",
      ]
    `);
  });

  it('cada tamaño sale del documento que lo dice', () => {
    const cita = (texto: string) => {
      const tipo = tipoDelTexto(estudiar(texto, 'cpp'));
      return tipo === null ? undefined : cifrasDe(tipo).cifras?.[0]?.cita;
    };
    expect(cita('struct S; extern int S::* a;')).toEqual({
      recurso: '06-2026-itanium-cxx-abi',
      lugar: '§2.3, «Member Pointers»',
    });
    expect(cita('extern int* a;')).toEqual({
      recurso: 'system-v-2025-amd64-psabi',
      lugar: 'figura 3.1, «Scalar Types»',
    });
    expect(cita('int a();')).toBeUndefined();
  });
});

describe('quitar', () => {
  const piezas = (texto: string, lenguaje: 'c' | 'cpp' = 'cpp') =>
    piezasQuitables(estudiar(texto, lenguaje)).map(({ id, que, sin, cambia }) => [id, que, sin, cambia]);

  it('dice qué es cada palabra y cómo queda el texto sin ella', () => {
    expect(piezas('struct S { inline virtual int f(const int n = 1, int = 2) const volatile; };'))
      .toMatchInlineSnapshot(`
        [
          [
            "pieza-1",
            "La palabra \`inline\`",
            "struct S { virtual int f(const int n = 1, int = 2) const volatile; };",
            false,
          ],
          [
            "pieza-2",
            "La palabra \`virtual\`",
            "struct S { inline int f(const int n = 1, int = 2) const volatile; };",
            false,
          ],
          [
            "pieza-3",
            "El \`const\` del parámetro \`n\`",
            "struct S { inline virtual int f(int n = 1, int = 2) const volatile; };",
            false,
          ],
          [
            "pieza-4",
            "El nombre del parámetro \`n\`",
            "struct S { inline virtual int f(const int = 1, int = 2) const volatile; };",
            false,
          ],
          [
            "pieza-5",
            "El valor por omisión \`1\`",
            "struct S { inline virtual int f(const int n, int = 2) const volatile; };",
            false,
          ],
          [
            "pieza-6",
            "El valor por omisión \`2\`",
            "struct S { inline virtual int f(const int n = 1, int) const volatile; };",
            false,
          ],
          [
            "pieza-7",
            "El \`const\` que habla del objeto",
            "struct S { inline virtual int f(const int n = 1, int = 2) volatile; };",
            true,
          ],
          [
            "pieza-8",
            "El \`volatile\` que habla del objeto",
            "struct S { inline virtual int f(const int n = 1, int = 2) const; };",
            true,
          ],
        ]
      `);
    expect(piezas('inline int f(const int n = 1, int = 2);')).toMatchInlineSnapshot(`
      [
        [
          "pieza-1",
          "La palabra \`inline\`",
          "int f(const int n = 1, int = 2);",
          false,
        ],
        [
          "pieza-2",
          "El \`const\` del parámetro \`n\`",
          "inline int f(int n = 1, int = 2);",
          false,
        ],
        [
          "pieza-3",
          "El nombre del parámetro \`n\`",
          "inline int f(const int = 1, int = 2);",
          false,
        ],
        [
          "pieza-4",
          "El valor por omisión \`1\`",
          "inline int f(const int n, int = 2);",
          false,
        ],
        [
          "pieza-5",
          "El valor por omisión \`2\`",
          "inline int f(const int n = 1, int);",
          false,
        ],
      ]
    `);
    expect(piezas('struct S; extern int S::* volatile a, * const volatile b;')).toMatchInlineSnapshot(`
      [
        [
          "pieza-1",
          "El \`const\` de detrás del \`*\`",
          "struct S; extern int S::* volatile a, * volatile b;",
          true,
        ],
        [
          "pieza-2",
          "El \`volatile\` de detrás del \`*\`",
          "struct S; extern int S::* volatile a, * const b;",
          true,
        ],
      ]
    `);
    expect(piezas('extern int *restrict a;', 'c')).toMatchInlineSnapshot(`
      [
        [
          "pieza-1",
          "La palabra \`extern\`",
          "int *restrict a;",
          false,
        ],
        [
          "pieza-2",
          "El \`restrict\` de detrás del \`*\`",
          "extern int * a;",
          true,
        ],
      ]
    `);
  });

  it('el mismo texto se estudia una sola vez', () => {
    const estudio = estudiar('extern const int a;', 'cpp');
    expect(piezasQuitables(estudio)).toBe(piezasQuitables(estudio));
  });
});

describe('asignar', () => {
  const alcanza = (texto: string, lenguaje: Lenguaje = 'cpp') =>
    objetosDelTexto(texto, lenguaje).map(({ expresion, cerrado }) => [expresion, cerrado]);

  it('los paréntesis salen solo donde hacen falta', () => {
    expect(alcanza('extern int (*a)[2][3];').map(([expresion]) => expresion)).toEqual([
      'a',
      '*a',
      '(*a)[0]',
      '(*a)[0][0]',
    ]);
    expect(alcanza('extern int *(*a[2])[3];').map(([expresion]) => expresion)).toEqual([
      'a',
      'a[0]',
      '*a[0]',
      '(*a[0])[0]',
      '*(*a[0])[0]',
    ]);
  });

  it.each([
    [
      'struct S { const int k; int n; }; extern struct S *p;',
      'lleva dentro `k`, que es `const`. En `(*p).n` sí se puede',
    ],
    ['struct S { const int k; }; extern struct S *p;', 'lleva dentro `k`, que es `const`'],
    [
      'struct D { const int k; }; struct S { struct D d; int n; }; extern struct S *p;',
      'lleva dentro `d.k`, que es `const`. En `(*p).n` sí se puede',
    ],
    [
      'struct D { const int k; }; struct S { struct D d[2]; }; extern struct S *p;',
      'lleva dentro `d.k`, que es `const`',
    ],
    ['struct S { const int k[2]; }; extern struct S *p;', 'lleva dentro `k`, que es `const`'],
    [
      'struct S { struct { const int k; int m; }; int n; }; extern struct S *p;',
      'lleva dentro `k`, que es `const`. En `(*p).n` sí se puede',
    ],
    [
      'struct S { union { const int k; int m; }; }; extern struct S *p;',
      'lleva dentro `k`, que es `const`. En `(*p).m` sí se puede',
    ],
    [
      'struct S { const int : 3; int n; }; extern struct S *p;',
      'lleva dentro un relleno sin nombre que es `const`',
    ],
    [
      'typedef struct { const int k; } A; typedef struct { int n; } B; extern A *p;',
      'lleva dentro `k`, que es `const`',
    ],
    ['struct S { const int *k; struct S *otro; }; extern struct S *p;', null],
    ['struct S; typedef struct S *PS; struct S { int n; }; extern PS p;', null],
    ['struct S; extern struct S *p;', 'de `S` solo se conoce el nombre'],
  ])('un `const` de dentro cierra el objeto entero: %s', (texto, porque) => {
    for (const lenguaje of ['c', 'cpp'] as const) {
      const [, cerrado] = alcanza(texto, lenguaje).at(1) ?? [];
      expect(cerrado?.replace('struct S', 'S') ?? null).toBe(porque);
    }
  });

  it.each([
    [
      'struct S { int &r; int n; }; extern S *p;',
      'lleva dentro `r`, que es una referencia y siempre nombra al mismo objeto. En `(*p).n` sí se puede',
    ],
    [
      'struct S { S &operator=(const S &) = delete; }; extern S *p;',
      'su clase no deja asignarlo: su `operator=` está borrado',
    ],
    ['struct S { S(S &&); int n; }; extern S *p;', 'su clase no deja asignarlo: su `operator=` está borrado'],
    [
      'struct D { D(D &&); }; struct S { D d; }; extern S *p;',
      'lleva dentro `d`, y su clase no deja asignarlo',
    ],
    ['struct S { const int k; S &operator=(const S &); }; extern S *p;', null],
    ['struct S { static const int k; int n; }; extern S *p;', null],
    [
      'struct B { const int k; }; struct S : public B { int n; }; extern S *p;',
      'lleva dentro `k`, que es `const`. En `(*p).n` sí se puede',
    ],
    ['extern std::mutex *p;', 'su clase no deja asignarlo: su `operator=` está borrado'],
  ])('en C++, también una referencia o un `operator=` borrado: %s', (texto, porque) => {
    expect(alcanza(texto).at(1)?.[1] ?? null).toBe(porque);
  });

  it('un objeto `volatile` de una clase no se asigna, y uno de un `enum` sí', () => {
    expect(alcanza('struct S { int n; }; extern volatile S a;')).toEqual([
      ['a', 'el `operator=` de su clase no admite objetos `volatile`'],
    ]);
    expect(alcanza('enum E { e }; extern volatile E a;')).toEqual([['a', null]]);
    expect(alcanza('extern volatile int a;')).toEqual([['a', null]]);
  });

  it('solo se prueba un objeto que existe', () => {
    const estado = { actividad: 'asignar', lenguaje: 'cpp', texto: 'extern int a;', probados: [] } as const;
    for (const id of ['objeto-2', 'objeto-1x', 'otro-objeto-1', 'objeto-x'])
      expect(motor.examinar(estado, id), id).toBeNull();
    expect(motor.examinar(estado, 'objeto-1')).not.toBeNull();
  });
});

describe('citar código', () => {
  it('cambia lo que rompería la cita', () => {
    expect(codigo(' int  a =\n `b`; ')).toBe("`int a = 'b';`");
  });
});
