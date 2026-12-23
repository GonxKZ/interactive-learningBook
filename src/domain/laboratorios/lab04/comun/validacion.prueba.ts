import { describe, expect, it } from 'vitest';
import type { Agregado, Lenguaje, Miembro } from './declaracion.ts';
import { declaraciones, explicarProblema, problemasDe, problemasDeLosTipos } from './validacion.ts';
import type { Problema } from './validacion.ts';

const VACIA: Agregado = { nombre: 'Vacia', clase: 'struct', miembros: [] };
const PUNTO: Agregado = {
  nombre: 'Punto',
  clase: 'struct',
  miembros: [
    { nombre: 'x', tipo: 'double' },
    { nombre: 'y', tipo: 'double' },
  ],
};
const UNION: Agregado = { nombre: 'Numero', clase: 'union', miembros: [{ nombre: 'i', tipo: 'int' }] };
const BASE: Agregado = {
  nombre: 'Base',
  clase: 'struct',
  bases: ['Vacia'],
  miembros: [{ nombre: 'b', tipo: 'int' }],
};
const SOLAPA: Agregado = {
  nombre: 'Solapa',
  clase: 'struct',
  miembros: [
    { nombre: 'v', tipo: 'Vacia', solapable: true },
    { nombre: 'i', tipo: 'int' },
    { nombre: 'c', tipo: 'char' },
  ],
};
/** Un tipo que en C no existe porque no existe uno de los suyos, que no es el primero. */
const LLEVA: Agregado = {
  nombre: 'Lleva',
  clase: 'struct',
  miembros: [
    { nombre: 'i', tipo: 'int' },
    { nombre: 'v', tipo: 'Vacia' },
  ],
};
const TIPOS = [VACIA, PUNTO, UNION, BASE, SOLAPA, LLEVA];

function primero(lenguaje: Lenguaje, agregado: Agregado): Problema | undefined {
  return problemasDe(agregado, declaraciones(TIPOS, lenguaje))[0];
}

const struct = (miembros: readonly Miembro[], resto: Partial<Agregado> = {}): Agregado => ({
  nombre: 'S',
  clase: 'struct',
  miembros,
  ...resto,
});

describe('lo que este modelo acepta', () => {
  it('acepta una struct corriente de C', () => {
    expect(
      primero(
        'c',
        struct([
          { nombre: 'a', tipo: 'char' },
          { nombre: 'p', tipo: 'Punto' },
        ]),
      ),
    ).toBeUndefined();
  });

  it('acepta una clase de C++ con bases y miembros solapables', () => {
    const clase = struct([{ nombre: 'v', tipo: 'Vacia', solapable: true }], { bases: ['Base'] });
    expect(primero('c++', clase)).toBeUndefined();
  });

  it('acepta los nombres de hasta cuatro partes y dieciséis letras', () => {
    for (const nombre of ['x', 'a1', 'abcdefghijklmnop', 'uno_dos_tres_4', 'b_abcdefghijklmno']) {
      expect(primero('c', struct([{ nombre, tipo: 'int' }])), nombre).toBeUndefined();
    }
  });

  it('acepta doce miembros, un array de 64 y una alineación de 64', () => {
    const doce = Array.from({ length: 12 }, (_, i) => ({ nombre: `m${i}`, tipo: 'char' }));
    expect(primero('c', struct(doce))).toBeUndefined();
    expect(primero('c', struct([{ nombre: 'a', tipo: 'char', cuantos: 64 }]))).toBeUndefined();
    expect(primero('c', struct([{ nombre: 'a', tipo: 'char', alinear: 64 }]))).toBeUndefined();
    expect(primero('c', struct([{ nombre: 'a', tipo: 'char' }], { alinear: 1 }))).toBeUndefined();
  });

  it('acepta empaquetar en C una struct con otra dentro', () => {
    expect(
      primero('c', struct([{ nombre: 'p', tipo: 'Punto' }], { empaquetado: true, alinear: 1 })),
    ).toBeUndefined();
  });

  it('acepta una clase con datos que choca tras un campo de bits: los dos compiladores la ponen igual', () => {
    const conDato: Agregado = {
      nombre: 'Dato',
      clase: 'struct',
      miembros: [
        { nombre: 'e', tipo: 'Vacia', solapable: true },
        { nombre: 'c', tipo: 'char' },
      ],
    };
    const agregado = struct([
      { nombre: 'a', tipo: 'Vacia', solapable: true },
      { nombre: 'b', tipo: 'Vacia', solapable: true },
      { nombre: 'x', tipo: 'unsigned', bits: 3 },
      { nombre: 't', tipo: 'Dato' },
    ]);
    expect(problemasDe(agregado, declaraciones([VACIA, conDato], 'c++'))).toEqual([]);
  });

  it('acepta los tipos de ejemplo de esta prueba', () => {
    expect(problemasDeLosTipos(TIPOS)).toEqual([]);
  });
});

describe('lo que rechaza, y por qué', () => {
  const casos: readonly (readonly [string, Lenguaje, Agregado, Problema['clase']])[] = [
    [
      'más miembros de los que caben en la regla',
      'c',
      struct(Array.from({ length: 13 }, (_, i) => ({ nombre: `m${i}`, tipo: 'char' }))),
      'miembros-de-mas',
    ],
    ['un nombre con mayúsculas', 'c', struct([{ nombre: 'Malo', tipo: 'int' }]), 'nombre-no-valido'],
    ['un nombre con mayúsculas detrás', 'c', struct([{ nombre: 'maL', tipo: 'int' }]), 'nombre-no-valido'],
    ['un nombre que acaba en guion bajo', 'c', struct([{ nombre: 'a_', tipo: 'int' }]), 'nombre-no-valido'],
    [
      'dos miembros con el mismo nombre',
      'c',
      struct([
        { nombre: 'a', tipo: 'int' },
        { nombre: 'a', tipo: 'char' },
      ]),
      'nombre-repetido',
    ],
    ['un tipo que no existe', 'c', struct([{ nombre: 'a', tipo: 'Nada' }]), 'tipo-desconocido'],
    [
      'una clase vacía en C',
      'c',
      struct([
        { nombre: 'a', tipo: 'Vacia' },
        { nombre: 'b', tipo: 'int' },
      ]),
      'tipo-de-cpp',
    ],
    ['un tipo con bases en C', 'c', struct([{ nombre: 'a', tipo: 'Base' }]), 'tipo-de-cpp'],
    ['un tipo con solapables en C', 'c', struct([{ nombre: 'a', tipo: 'Solapa' }]), 'tipo-de-cpp'],
    ['un tipo con otro de C++ dentro', 'c', struct([{ nombre: 'a', tipo: 'Lleva' }]), 'tipo-de-cpp'],
    [
      'un campo de bits de double',
      'c',
      struct([{ nombre: 'a', tipo: 'double', bits: 3 }]),
      'campo-no-entero',
    ],
    [
      'un campo de bits de una struct',
      'c',
      struct([{ nombre: 'a', tipo: 'Punto', bits: 3 }]),
      'campo-no-entero',
    ],
    [
      'un campo más ancho que su tipo',
      'c',
      struct([{ nombre: 'a', tipo: 'char', bits: 9 }]),
      'ancho-no-valido',
    ],
    ['un ancho negativo', 'c', struct([{ nombre: 'a', tipo: 'int', bits: -1 }]), 'ancho-no-valido'],
    ['un ancho con decimales', 'c', struct([{ nombre: 'a', tipo: 'int', bits: 1.5 }]), 'ancho-no-valido'],
    [
      'un ancho cero con nombre',
      'c',
      struct([{ nombre: 'a', tipo: 'int', bits: 0 }]),
      'ancho-cero-con-nombre',
    ],
    [
      'un miembro sin nombre que no es campo de bits',
      'c',
      struct([
        { nombre: 'b', tipo: 'int' },
        { nombre: 'a', tipo: 'int', anonimo: true },
      ]),
      'sin-nombre-sin-bits',
    ],
    [
      'un campo de bits con alignas',
      'c',
      struct([{ nombre: 'a', tipo: 'int', bits: 3, alinear: 8 }]),
      'campo-con-extras',
    ],
    [
      'un campo de bits que es un array',
      'c',
      struct([{ nombre: 'a', tipo: 'int', bits: 3, cuantos: 2 }]),
      'campo-con-extras',
    ],
    [
      'un campo de bits flexible',
      'c',
      struct([{ nombre: 'a', tipo: 'int', bits: 3, flexible: true }]),
      'campo-con-extras',
    ],
    [
      'un campo de bits solapable',
      'c++',
      struct([{ nombre: 'a', tipo: 'int', bits: 3, solapable: true }]),
      'campo-con-extras',
    ],
    [
      'un campo de bits de bool más ancho que uno',
      'c',
      struct([{ nombre: 'a', tipo: 'bool', bits: 2 }]),
      'ancho-no-valido',
    ],
    [
      'un array de cero elementos',
      'c',
      struct([{ nombre: 'a', tipo: 'int', cuantos: 0 }]),
      'cuantos-no-valido',
    ],
    [
      'un array demasiado largo',
      'c',
      struct([{ nombre: 'a', tipo: 'int', cuantos: 65 }]),
      'cuantos-no-valido',
    ],
    [
      'un miembro flexible en C++',
      'c++',
      struct([
        { nombre: 'n', tipo: 'int' },
        { nombre: 'a', tipo: 'int', flexible: true },
      ]),
      'flexible-en-cpp',
    ],
    [
      'un miembro flexible en una unión',
      'c',
      struct(
        [
          { nombre: 'n', tipo: 'int' },
          { nombre: 'a', tipo: 'int', flexible: true },
        ],
        { clase: 'union' },
      ),
      'flexible-en-union',
    ],
    [
      'un miembro flexible que no es el último',
      'c',
      struct([
        { nombre: 'a', tipo: 'int', flexible: true },
        { nombre: 'n', tipo: 'int' },
      ]),
      'flexible-no-ultimo',
    ],
    [
      'un miembro flexible solo',
      'c',
      struct([{ nombre: 'a', tipo: 'int', flexible: true }]),
      'flexible-solo',
    ],
    [
      'un miembro flexible con alignas',
      'c',
      struct([
        { nombre: 'n', tipo: 'int' },
        { nombre: 'a', tipo: 'int', flexible: true, alinear: 16 },
      ]),
      'flexible-con-extras',
    ],
    [
      'un miembro flexible con número de elementos',
      'c',
      struct([
        { nombre: 'n', tipo: 'int' },
        { nombre: 'a', tipo: 'int', flexible: true, cuantos: 2 },
      ]),
      'flexible-con-extras',
    ],
    [
      'un miembro flexible solapable',
      'c',
      struct([
        { nombre: 'n', tipo: 'int' },
        { nombre: 'a', tipo: 'Punto', flexible: true, solapable: true },
      ]),
      'flexible-con-extras',
    ],
    ['un alignas de cero', 'c', struct([{ nombre: 'a', tipo: 'char', alinear: 0 }]), 'alineacion-no-valida'],
    [
      'un alignas de medio byte',
      'c',
      struct([{ nombre: 'a', tipo: 'char', alinear: 0.5 }]),
      'alineacion-no-valida',
    ],
    [
      'una struct alineada a 128',
      'c',
      struct([{ nombre: 'a', tipo: 'int' }], { alinear: 128 }),
      'alineacion-no-valida',
    ],
    [
      'un alignas que no es potencia de dos',
      'c',
      struct([{ nombre: 'a', tipo: 'int', alinear: 12 }]),
      'alineacion-no-valida',
    ],
    [
      'un alignas de más de 64',
      'c',
      struct([{ nombre: 'a', tipo: 'int', alinear: 128 }]),
      'alineacion-no-valida',
    ],
    [
      'un alignas que baja la alineación',
      'c',
      struct([{ nombre: 'a', tipo: 'int', alinear: 2 }]),
      'alineacion-menor',
    ],
    [
      'una struct alineada a 3',
      'c',
      struct([{ nombre: 'a', tipo: 'int' }], { alinear: 3 }),
      'alineacion-no-valida',
    ],
    [
      'una struct a la que se pide menos alineación de la que ya tiene',
      'c++',
      struct([{ nombre: 'a', tipo: 'int' }], { alinear: 2 }),
      'alineacion-menor-struct',
    ],
    [
      '[[no_unique_address]] en C',
      'c',
      struct([{ nombre: 'a', tipo: 'Punto', solapable: true }]),
      'solapable-en-c',
    ],
    [
      '[[no_unique_address]] en un escalar',
      'c++',
      struct([{ nombre: 'a', tipo: 'int', solapable: true }]),
      'solapable-no-clase',
    ],
    [
      '[[no_unique_address]] en un array',
      'c++',
      struct([{ nombre: 'a', tipo: 'Vacia', cuantos: 2, solapable: true }]),
      'solapable-no-clase',
    ],
    [
      '[[no_unique_address]] en una unión',
      'c++',
      struct([{ nombre: 'a', tipo: 'Vacia', solapable: true }], { clase: 'union' }),
      'solapable-en-union',
    ],
    ['bases en C', 'c', struct([{ nombre: 'a', tipo: 'int' }], { bases: ['Punto'] }), 'bases-en-c'],
    [
      'una unión con bases',
      'c++',
      struct([{ nombre: 'a', tipo: 'int' }], { clase: 'union', bases: ['Punto'] }),
      'bases-en-union',
    ],
    ['una base que no existe', 'c++', struct([], { bases: ['Nada'] }), 'base-desconocida'],
    ['un escalar como base', 'c++', struct([], { bases: ['int'] }), 'base-desconocida'],
    ['la misma base dos veces', 'c++', struct([], { bases: ['Punto', 'Punto'] }), 'base-repetida'],
    ['una unión como base', 'c++', struct([], { bases: ['Numero'] }), 'base-union'],
    ['una base que ya llega por otra', 'c++', struct([], { bases: ['Vacia', 'Base'] }), 'base-ambigua'],
    [
      'empaquetar una clase con bases',
      'c++',
      struct([{ nombre: 'a', tipo: 'int' }], { bases: ['Punto'], empaquetado: true }),
      'empaquetado-cpp',
    ],
    [
      'empaquetar una clase con miembros solapables',
      'c++',
      struct([{ nombre: 'a', tipo: 'Vacia', solapable: true }], { empaquetado: true }),
      'empaquetado-cpp',
    ],
    [
      'empaquetar una clase con un miembro que no es POD',
      'c++',
      struct([{ nombre: 'b', tipo: 'Base' }], { empaquetado: true }),
      'empaquetado-cpp',
    ],
    [
      'empaquetar una clase con un miembro que lleva [[no_unique_address]] dentro',
      'c++',
      struct([{ nombre: 's', tipo: 'Solapa' }], { empaquetado: true }),
      'empaquetado-cpp',
    ],
    [
      'una base cuyo relleno final se discute',
      'c++',
      struct([{ nombre: 'z', tipo: 'char' }], { bases: ['Solapa'] }),
      'relleno-discutido',
    ],
    [
      'un miembro solapable cuyo relleno final se discute',
      'c++',
      struct([
        { nombre: 's', tipo: 'Solapa', solapable: true },
        { nombre: 'z', tipo: 'char' },
      ]),
      'relleno-discutido',
    ],
    [
      'un miembro vacío solapable que choca en cero tras un campo de bits a medio byte',
      'c++',
      struct([
        { nombre: 'c', tipo: 'char' },
        { nombre: 'e1', tipo: 'Vacia', solapable: true },
        { nombre: 'x', tipo: 'unsigned', bits: 3 },
        { nombre: 'e2', tipo: 'Vacia', solapable: true },
      ]),
      'vacio-tras-bits-discutido',
    ],
    [
      'un campo de bits detrás de un vacío solapable puesto a medio byte',
      'c++',
      struct([
        { nombre: 'a', tipo: 'unsigned', bits: 6 },
        { nombre: 'v', tipo: 'Vacia', solapable: true },
        { nombre: 'b', tipo: 'unsigned', bits: 2 },
      ]),
      'bits-tras-vacio-discutido',
    ],
    [
      'un vacío solapable con alignas que no cabe en el byte 0',
      'c++',
      struct([
        { nombre: 'a', tipo: 'Vacia' },
        { nombre: 'b', tipo: 'Vacia', solapable: true, alinear: 8 },
      ]),
      'vacio-alineado-discutido',
    ],
    ['una struct de C sin miembros', 'c', struct([]), 'sin-miembros-con-nombre'],
    [
      'una struct de C con solo un campo sin nombre',
      'c',
      struct([{ nombre: 'h', tipo: 'int', bits: 3, anonimo: true }]),
      'sin-miembros-con-nombre',
    ],
    ['una unión vacía en C++', 'c++', struct([], { clase: 'union' }), 'sin-miembros-con-nombre'],
    [
      'una struct que no cabe en la regla',
      'c',
      struct([{ nombre: 'a', tipo: 'long double', cuantos: 33 }]),
      'demasiado-grande',
    ],
  ];

  it.each(casos)('rechaza %s', (_que, lenguaje, agregado, clase) => {
    expect(primero(lenguaje, agregado)?.clase).toBe(clase);
  });

  it('explica cada problema con las palabras que se revisaron', async () => {
    const frases = casos.map(([que, lenguaje, agregado]) => {
      const problema = primero(lenguaje, agregado);
      return `${que}: ${problema === undefined ? 'NADA' : explicarProblema(problema)}`;
    });
    await expect(`${frases.join('\n')}\n`).toMatchFileSnapshot('_pruebas/problemas.txt');
  });

  it('deja pedir alineación a una struct empaquetada aunque sea menor que la de sus miembros', () => {
    expect(
      primero('c++', struct([{ nombre: 'a', tipo: 'int' }], { empaquetado: true, alinear: 2 })),
    ).toBeUndefined();
  });

  it('dice los números que vienen al caso', () => {
    const ancho = primero('c', struct([{ nombre: 'a', tipo: 'char', bits: 9 }]));
    const grande = primero('c', struct([{ nombre: 'a', tipo: 'long double', cuantos: 33 }]));
    const menor = primero('c', struct([{ nombre: 'a', tipo: 'int', alinear: 2 }]));
    expect(
      [ancho, grande, menor].map((problema) => (problema === undefined ? '' : explicarProblema(problema))),
    ).toEqual([
      'Un `char` tiene 8 bits: un campo de bits suyo puede tener de 1 a 8, o 0 si no tiene nombre.',
      'Así ocuparía 528 bytes, y la regla de esta mesa llega hasta 512.',
      'El miembro `a` es un `int`, que pide alineación 4: `alignas(2)` no puede bajarla.',
    ]);
  });
});

describe('los tipos que se definen antes', () => {
  it('rechazan un nombre de tipo que no es una mayúscula seguida de letras y cifras', () => {
    for (const nombre of ['punto', 'elPunto', 'Pun_to', 'Punto3D ']) {
      expect(problemasDeLosTipos([{ ...VACIA, nombre }]).map(explicarProblema)).toEqual([
        `El nombre de tipo \`${nombre}\` no vale aquí: empieza por mayúscula y sigue con letras y cifras.`,
      ]);
    }
    expect(problemasDeLosTipos([{ ...VACIA, nombre: 'Punto3D' }])).toEqual([]);
  });

  it('rechazan dos tipos con el mismo nombre', () => {
    expect(problemasDeLosTipos([VACIA, PUNTO, VACIA]).map(explicarProblema)).toEqual([
      'Ya hay un tipo que se llama `Vacia`.',
    ]);
  });

  it('solo pueden usar los que están definidos antes', () => {
    const usaElSiguiente: Agregado = {
      nombre: 'A',
      clase: 'struct',
      miembros: [{ nombre: 'p', tipo: 'Punto' }],
    };
    expect(problemasDeLosTipos([usaElSiguiente, PUNTO]).map(({ clase }) => clase)).toEqual([
      'tipo-desconocido',
    ]);
  });
});
