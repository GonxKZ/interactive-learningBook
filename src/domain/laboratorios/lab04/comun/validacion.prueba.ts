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
const TIPOS = [VACIA, PUNTO, UNION, BASE, SOLAPA];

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

  it('explica cada problema con una frase que empieza en mayúscula y acaba en punto', () => {
    for (const [, lenguaje, agregado] of casos) {
      const problema = primero(lenguaje, agregado);
      const texto = problema === undefined ? '' : explicarProblema(problema);
      expect(texto).toMatch(/^[A-ZÁÉÍÓÚÑ¿«].*[.]$/u);
    }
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
  it('rechazan un nombre de tipo que no empieza por mayúscula', () => {
    expect(
      problemasDeLosTipos([{ nombre: 'punto', clase: 'struct', miembros: [] }]).map(({ clase }) => clase),
    ).toEqual(['nombre-de-tipo-no-valido']);
  });

  it('rechazan dos tipos con el mismo nombre', () => {
    expect(problemasDeLosTipos([VACIA, VACIA]).map(({ clase }) => clase)).toEqual(['tipo-repetido']);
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
