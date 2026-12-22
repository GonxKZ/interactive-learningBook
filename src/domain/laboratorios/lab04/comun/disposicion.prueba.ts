/**
 * Ejemplos con el resultado que dan GCC 15.2 y Clang 21.1.8 en x86-64 (`sizeof`, `alignof`, `offsetof`
 * y, en los campos de bits, el primer bit que se enciende al escribir unos en el campo). Los dos
 * compiladores coinciden en todos. El contraste de `pruebas/lab04/struct` repite lo mismo con miles de
 * declaraciones al azar.
 */
import { describe, expect, it } from 'vitest';
import type { Agregado, Lenguaje, Miembro } from './declaracion.ts';
import {
  cerrar,
  colocarBase,
  colocarMiembro,
  disponer,
  disponerTipos,
  empezar,
  formaDeMiembro,
} from './disposicion.ts';

interface Caso {
  readonly que: string;
  readonly lenguaje: Lenguaje;
  readonly tipos?: readonly Agregado[];
  readonly agregado: Agregado;
  readonly bytes: number;
  readonly alineacion: number;
  /** Bit en el que empieza cada componente que se nombra. */
  readonly desde: Readonly<Record<string, number>>;
}

const m = (nombre: string, tipo: string, resto: Partial<Miembro> = {}): Miembro => ({
  nombre,
  tipo,
  ...resto,
});
const struct = (nombre: string, miembros: readonly Miembro[], resto: Partial<Agregado> = {}): Agregado => ({
  nombre,
  clase: 'struct',
  miembros,
  ...resto,
});

const E = struct('E', []);
const E2 = struct('E2', []);
const A = struct('A', [m('i', 'int'), m('c', 'char')]);
const B = struct('B', [m('d', 'char')], { bases: ['A'] });
const T1 = struct('T1', [m('x', 'int')], { bases: ['E'] });
const EA = struct('EA', [], { alinear: 16 });
const F = struct('F', [m('e', 'E', { solapable: true })]);
const I = struct('I', [m('i', 'int'), m('c', 'char', { bits: 3 })]);
const CON_VACIO: Agregado = {
  nombre: 'Dato',
  clase: 'union',
  miembros: [m('n', 'int'), m('nada', 'E'), m('c', 'char')],
};
const P2 = struct('P2', [m('c', 'char', { bits: 3 })], { bases: ['E'] });

const CASOS: readonly Caso[] = [
  {
    que: 'un char, un double y un char: relleno en medio y al final',
    lenguaje: 'c',
    agregado: struct('S', [m('a', 'char'), m('b', 'double'), m('c', 'char')]),
    bytes: 24,
    alineacion: 8,
    desde: { a: 0, b: 64, c: 128 },
  },
  {
    que: 'los mismos miembros de mayor a menor',
    lenguaje: 'c',
    agregado: struct('S', [m('b', 'double'), m('a', 'char'), m('c', 'char')]),
    bytes: 16,
    alineacion: 8,
    desde: { b: 0, a: 64, c: 72 },
  },
  {
    que: 'empaquetada: ni relleno ni alineación',
    lenguaje: 'c',
    agregado: struct('S', [m('a', 'char'), m('b', 'double'), m('c', 'char')], { empaquetado: true }),
    bytes: 10,
    alineacion: 1,
    desde: { a: 0, b: 8, c: 72 },
  },
  {
    que: 'empaquetada y alineada a 8: los miembros siguen pegados',
    lenguaje: 'c',
    agregado: struct('S', [m('c', 'char'), m('d', 'double')], { empaquetado: true, alinear: 8 }),
    bytes: 16,
    alineacion: 8,
    desde: { c: 0, d: 8 },
  },
  {
    que: 'empaquetada, con un miembro que pide alineación a 4',
    lenguaje: 'c',
    agregado: struct('S', [m('c', 'char'), m('i', 'int', { alinear: 4 }), m('d', 'char')], {
      empaquetado: true,
    }),
    bytes: 12,
    alineacion: 4,
    desde: { c: 0, i: 32, d: 64 },
  },
  {
    que: 'un campo de bits de ancho cero lleva al siguiente int, y no alinea la struct',
    lenguaje: 'c',
    agregado: struct('S', [m('a', 'char'), m('cero', 'int', { bits: 0, anonimo: true }), m('b', 'char')]),
    bytes: 5,
    alineacion: 1,
    desde: { a: 0, b: 32 },
  },
  {
    que: 'un campo de bits de ancho cero al final también cuenta en el tamaño',
    lenguaje: 'c',
    agregado: struct('S', [m('a', 'char'), m('cero', 'int', { bits: 0, anonimo: true })]),
    bytes: 4,
    alineacion: 1,
    desde: { a: 0 },
  },
  {
    que: 'un campo de bits comparte su int con el char de delante',
    lenguaje: 'c',
    agregado: struct('S', [m('c', 'char'), m('x', 'unsigned', { bits: 3 })]),
    bytes: 4,
    alineacion: 4,
    desde: { c: 0, x: 8 },
  },
  {
    que: 'un campo de bits sin nombre ocupa sus bits, pero no alinea',
    lenguaje: 'c',
    agregado: struct('S', [m('c', 'char'), m('hueco', 'int', { bits: 5, anonimo: true }), m('d', 'char')]),
    bytes: 3,
    alineacion: 1,
    desde: { c: 0, hueco: 8, d: 16 },
  },
  {
    que: 'el campo que no cabe en lo que queda de su unidad salta a la siguiente',
    lenguaje: 'c',
    agregado: struct('S', [m('a', 'unsigned', { bits: 30 }), m('b', 'unsigned', { bits: 4 })]),
    bytes: 8,
    alineacion: 4,
    desde: { a: 0, b: 32 },
  },
  {
    que: 'empaquetados, los campos de bits se parten entre unidades',
    lenguaje: 'c',
    agregado: struct('S', [m('a', 'unsigned', { bits: 30 }), m('b', 'unsigned', { bits: 4 })], {
      empaquetado: true,
    }),
    bytes: 5,
    alineacion: 1,
    desde: { a: 0, b: 30 },
  },
  {
    que: 'la unidad la decide el tipo del campo: dos bits de char caben al final del primer int',
    lenguaje: 'c',
    agregado: struct('S', [m('a', 'unsigned', { bits: 30 }), m('b', 'unsigned char', { bits: 2 })]),
    bytes: 4,
    alineacion: 4,
    desde: { a: 0, b: 30 },
  },
  {
    que: 'cuatro bits de char ya no caben en el byte 3',
    lenguaje: 'c',
    agregado: struct('S', [m('a', 'unsigned', { bits: 30 }), m('b', 'unsigned char', { bits: 4 })]),
    bytes: 8,
    alineacion: 4,
    desde: { a: 0, b: 32 },
  },
  {
    que: 'un campo de 60 bits de long no cabe detrás de un char',
    lenguaje: 'c',
    agregado: struct('S', [m('c', 'char'), m('x', 'long', { bits: 60 })]),
    bytes: 16,
    alineacion: 8,
    desde: { c: 0, x: 64 },
  },
  {
    que: 'los bool de un bit y el char de en medio',
    lenguaje: 'c',
    agregado: struct('S', [m('a', 'bool', { bits: 1 }), m('c', 'char'), m('b', 'bool', { bits: 1 })]),
    bytes: 3,
    alineacion: 1,
    desde: { a: 0, c: 8, b: 16 },
  },
  {
    que: 'ancho cero y después otro campo de bits',
    lenguaje: 'c',
    agregado: struct('S', [
      m('c', 'char'),
      m('cero', 'unsigned', { bits: 0, anonimo: true }),
      m('x', 'unsigned', { bits: 3 }),
    ]),
    bytes: 8,
    alineacion: 4,
    desde: { c: 0, x: 32 },
  },
  {
    que: 'el miembro flexible no suma su tamaño, pero sí su alineación',
    lenguaje: 'c',
    agregado: struct('S', [m('tipo', 'char'), m('datos', 'double', { flexible: true })]),
    bytes: 8,
    alineacion: 8,
    desde: { tipo: 0, datos: 64 },
  },
  {
    que: 'el miembro flexible empieza en el primer múltiplo de su alineación',
    lenguaje: 'c',
    agregado: struct('S', [m('n', 'int'), m('c', 'char'), m('d', 'double', { flexible: true })]),
    bytes: 8,
    alineacion: 8,
    desde: { n: 0, c: 32, d: 64 },
  },
  {
    que: 'una unión mide lo que su miembro mayor, redondeado a su alineación',
    lenguaje: 'c',
    agregado: {
      nombre: 'U',
      clase: 'union',
      miembros: [m('c', 'char'), m('d', 'double'), m('v', 'int', { cuantos: 3 })],
    },
    bytes: 16,
    alineacion: 8,
    desde: { c: 0, d: 0, v: 0 },
  },
  {
    que: 'en una unión, un campo de bits con nombre alinea como su tipo',
    lenguaje: 'c',
    agregado: { nombre: 'U', clase: 'union', miembros: [m('c', 'char'), m('x', 'unsigned', { bits: 3 })] },
    bytes: 4,
    alineacion: 4,
    desde: { c: 0, x: 0 },
  },
  {
    que: 'una struct dentro de otra se coloca entera, con su alineación',
    lenguaje: 'c',
    tipos: [A],
    agregado: struct('S', [m('c', 'char'), m('a', 'A'), m('d', 'char')]),
    bytes: 16,
    alineacion: 4,
    desde: { c: 0, a: 32, d: 96 },
  },
  {
    que: 'en C++ una clase vacía ocupa un byte',
    lenguaje: 'c++',
    agregado: E,
    bytes: 1,
    alineacion: 1,
    desde: {},
  },
  {
    que: 'la base vacía no ocupa nada',
    lenguaje: 'c++',
    tipos: [E],
    agregado: struct('D', [m('x', 'int')], { bases: ['E'] }),
    bytes: 4,
    alineacion: 4,
    desde: { E: 0, x: 0 },
  },
  {
    que: 'como miembro, la clase vacía sí ocupa su byte',
    lenguaje: 'c++',
    tipos: [E],
    agregado: struct('M', [m('v', 'E'), m('x', 'int')]),
    bytes: 8,
    alineacion: 4,
    desde: { v: 0, x: 32 },
  },
  {
    que: 'con [[no_unique_address]] el miembro vacío se pone debajo de otro',
    lenguaje: 'c++',
    tipos: [E],
    agregado: struct('N', [m('v', 'E', { solapable: true }), m('x', 'int')]),
    bytes: 4,
    alineacion: 4,
    desde: { v: 0, x: 0 },
  },
  {
    que: 'dos vacíos del mismo tipo no pueden compartir dirección',
    lenguaje: 'c++',
    tipos: [E],
    agregado: struct('N', [m('a', 'E', { solapable: true }), m('b', 'E', { solapable: true })]),
    bytes: 2,
    alineacion: 1,
    desde: { a: 0, b: 8 },
  },
  {
    que: 'un miembro vacío no puede caer donde está la base del mismo tipo',
    lenguaje: 'c++',
    tipos: [E],
    agregado: struct('C', [m('e', 'E')], { bases: ['E'] }),
    bytes: 2,
    alineacion: 1,
    desde: { E: 0, e: 8 },
  },
  {
    que: 'el choque también cuenta con los vacíos que hay dentro de un miembro',
    lenguaje: 'c++',
    tipos: [E, T1],
    agregado: struct('S', [m('t', 'T1')], { bases: ['E'] }),
    bytes: 8,
    alineacion: 4,
    desde: { E: 0, t: 32 },
  },
  {
    que: 'y con los elementos de un array de vacíos',
    lenguaje: 'c++',
    tipos: [E],
    agregado: struct('H', [m('arr', 'E', { cuantos: 2 })], { bases: ['E'] }),
    bytes: 3,
    alineacion: 1,
    desde: { E: 0, arr: 8 },
  },
  {
    que: 'dos bases vacías de tipos distintos comparten el byte 0',
    lenguaje: 'c++',
    tipos: [E, E2],
    agregado: struct('G', [m('c', 'char')], { bases: ['E', 'E2'] }),
    bytes: 1,
    alineacion: 1,
    desde: { E: 0, E2: 0, c: 0 },
  },
  {
    que: 'el relleno final de una base POD no se aprovecha',
    lenguaje: 'c++',
    tipos: [A],
    agregado: struct('B', [m('d', 'char')], { bases: ['A'] }),
    bytes: 12,
    alineacion: 4,
    desde: { A: 0, d: 64 },
  },
  {
    que: 'el de una base que no es POD, sí',
    lenguaje: 'c++',
    tipos: [A, B],
    agregado: struct('C', [m('e', 'char')], { bases: ['B'] }),
    bytes: 12,
    alineacion: 4,
    desde: { B: 0, e: 72 },
  },
  {
    que: 'un miembro solapable POD no presta su relleno',
    lenguaje: 'c++',
    tipos: [A],
    agregado: struct('N', [m('a', 'A', { solapable: true }), m('d', 'char')]),
    bytes: 12,
    alineacion: 4,
    desde: { a: 0, d: 64 },
  },
  {
    que: 'un miembro solapable que no es POD presta su relleno',
    lenguaje: 'c++',
    tipos: [A, B],
    agregado: struct('N', [m('b', 'B', { solapable: true }), m('e', 'char')]),
    bytes: 12,
    alineacion: 4,
    desde: { b: 0, e: 72 },
  },
  {
    que: 'una clase vacía alineada a 16 mide 16 y su derivada también',
    lenguaje: 'c++',
    tipos: [EA],
    agregado: struct('D', [m('c', 'char')], { bases: ['EA'] }),
    bytes: 16,
    alineacion: 16,
    desde: { EA: 0, c: 0 },
  },
  {
    que: 'una clase con solo un miembro vacío solapable es vacía',
    lenguaje: 'c++',
    tipos: [E, F],
    agregado: struct('D', [m('x', 'int')], { bases: ['F'] }),
    bytes: 4,
    alineacion: 4,
    desde: { F: 0, x: 0 },
  },
  {
    que: 'un campo de bits de la derivada no entra en el último byte a medias de la base',
    lenguaje: 'c++',
    tipos: [E, P2],
    agregado: struct('Q', [m('d', 'char', { bits: 2 })], { bases: ['P2'] }),
    bytes: 2,
    alineacion: 1,
    desde: { P2: 0, d: 8 },
  },
  {
    que: 'detrás de una base que no es POD, un campo de bits empieza donde acaban sus datos',
    lenguaje: 'c++',
    tipos: [A, B],
    agregado: struct('K', [m('f', 'char', { bits: 2 })], { bases: ['B'] }),
    bytes: 12,
    alineacion: 4,
    desde: { B: 0, f: 72 },
  },
  {
    que: 'detrás de una base POD, en el primer byte después de todo su tamaño',
    lenguaje: 'c++',
    tipos: [I],
    agregado: struct('J', [m('d', 'char', { bits: 2 })], { bases: ['I'] }),
    bytes: 12,
    alineacion: 4,
    desde: { I: 0, d: 64 },
  },
  {
    que: 'una clase con un miembro vacío corriente no es vacía: como base gasta su byte',
    lenguaje: 'c++',
    tipos: [E, struct('W', [m('e', 'E')])],
    agregado: struct('D', [m('c', 'char')], { bases: ['W'] }),
    bytes: 2,
    alineacion: 1,
    desde: { W: 0, c: 8 },
  },
  {
    que: 'una clase con un vacío dentro busca el siguiente byte si en el suyo ya hay otro igual',
    lenguaje: 'c++',
    tipos: [E, struct('T', [m('e', 'E', { solapable: true }), m('c', 'char')])],
    agregado: struct('X', [
      m('a', 'E', { solapable: true }),
      m('b', 'E', { solapable: true }),
      m('x', 'unsigned', { bits: 3 }),
      m('t', 'T'),
      m('z', 'char'),
    ]),
    bytes: 4,
    alineacion: 4,
    desde: { a: 0, b: 8, x: 0, t: 16, z: 24 },
  },
  {
    que: 'el miembro vacío de una unión también es de su tipo, y no comparte byte con una base igual',
    lenguaje: 'c++',
    tipos: [E, CON_VACIO],
    agregado: struct('S', [m('d', 'Dato')], { bases: ['E'] }),
    bytes: 8,
    alineacion: 4,
    desde: { E: 0, d: 32 },
  },
  {
    que: 'dentro de una unión, un miembro vacío no estorba si fuera no hay otro de su tipo',
    lenguaje: 'c++',
    tipos: [E, E2, CON_VACIO],
    agregado: struct('S', [m('d', 'Dato')], { bases: ['E2'] }),
    bytes: 4,
    alineacion: 4,
    desde: { E2: 0, d: 0 },
  },
];

function disponerCaso({ lenguaje, tipos = [], agregado }: Caso) {
  return disponer(agregado, { lenguaje, entorno: disponerTipos(tipos, lenguaje) });
}

describe('la disposición de una struct en x86-64', () => {
  it.each(CASOS)('$que', (caso) => {
    const disposicion = disponerCaso(caso);
    const desde = Object.fromEntries(
      disposicion.colocados
        .filter(({ componente }) => Object.hasOwn(caso.desde, componente))
        .map(({ componente, desde: bit }) => [componente, bit]),
    );
    expect({ bytes: disposicion.bytes, alineacion: disposicion.alineacion, desde }).toEqual({
      bytes: caso.bytes,
      alineacion: caso.alineacion,
      desde: caso.desde,
    });
  });
});

describe('por qué cae cada miembro donde cae', () => {
  const contexto = { lenguaje: 'c', entorno: [] } as const;
  const tres = struct('S', [m('a', 'char'), m('b', 'double'), m('c', 'char')]);

  it('el double salta siete bytes hasta su múltiplo de 8 y el char que sigue va pegado', () => {
    const { colocados } = disponer(tres, contexto);
    expect(colocados.map(({ componente, motivo, antes }) => [componente, motivo, antes])).toEqual([
      ['a', 'seguido', 0],
      ['b', 'alineado', 8],
      ['c', 'seguido', 128],
    ]);
  });

  it('el campo de bits que no cabe dice que ha saltado de unidad', () => {
    const bits = struct('S', [m('a', 'unsigned', { bits: 30 }), m('b', 'unsigned', { bits: 4 })]);
    expect(disponer(bits, contexto).colocados.map(({ motivo }) => motivo)).toEqual([
      'seguido',
      'otra-unidad',
    ]);
  });

  it('cuenta las posiciones que descarta por un choque entre vacíos', () => {
    const vacios = { lenguaje: 'c++', entorno: disponerTipos([E], 'c++') } as const;
    const dos = struct('N', [m('a', 'E', { solapable: true }), m('b', 'E', { solapable: true })]);
    expect(disponer(dos, vacios).colocados.map(({ motivo, choques }) => [motivo, choques])).toEqual([
      ['en-cero', 0],
      ['choque', 1],
    ]);
  });

  it('colocar uno a uno y cerrar da lo mismo que disponer de golpe', () => {
    const vacios = { lenguaje: 'c++', entorno: disponerTipos([E, A, B], 'c++') } as const;
    const clase = struct('C', [m('e', 'char'), m('v', 'E', { solapable: true })], { bases: ['B'] });
    const [primero, segundo] = clase.miembros;
    if (primero === undefined || segundo === undefined) throw new Error('faltan miembros');
    const paso = colocarMiembro(
      colocarMiembro(colocarBase(empezar(clase), 'B', clase, vacios), primero, clase, vacios),
      segundo,
      clase,
      vacios,
    );
    expect(cerrar(paso, clase, vacios)).toEqual(disponer(clase, vacios));
  });
});

describe('las clases cuyo relleno final GCC y Clang tratan distinto', () => {
  const G = struct('G', [m('e', 'E', { solapable: true }), m('i', 'int'), m('c', 'char')]);
  const GE = struct('GE', [m('e', 'E', { solapable: true })]);
  const conG = struct('W', [m('g', 'G'), m('x', 'char')]);
  const soloG = struct('W1', [m('g', 'G')]);
  const entorno = disponerTipos([E, A, G, GE, conG, soloG], 'c++');
  const discutida = (nombre: string): boolean | undefined =>
    entorno.find((tipo) => tipo.nombre === nombre)?.discutida;

  it('lo es la que tiene un miembro solapable y relleno al final', () => {
    expect([discutida('G'), discutida('W')]).toEqual([true, true]);
  });

  it('no lo es la que no tiene relleno al final, ni la vacía, ni la que no tiene solapables', () => {
    expect([discutida('W1'), discutida('GE'), discutida('A'), discutida('E')]).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });
});

describe('lo que hace falta saber de un miembro para colocarlo', () => {
  const conX = struct('Con', [m('e', 'E'), m('x', 'char')]);
  const contexto = { lenguaje: 'c++', entorno: disponerTipos([E, conX, F], 'c++') } as const;
  const corriente = { vacia: false, pod: true, vacios: [], conSolapables: false, discutida: false };

  it('de un escalar y de un array de escalares, el tamaño y la alineación', () => {
    expect(formaDeMiembro(m('i', 'int'), contexto)).toEqual({
      ...corriente,
      bytes: 4,
      alineacion: 4,
      propios: 4,
    });
    expect(formaDeMiembro(m('i', 'short', { cuantos: 3 }), contexto)).toEqual({
      ...corriente,
      bytes: 6,
      alineacion: 2,
      propios: 6,
    });
  });

  it('de un array de clases, también dónde está cada vacío de cada elemento', () => {
    expect(formaDeMiembro(m('g', 'Con', { cuantos: 3 }), contexto)).toEqual({
      ...corriente,
      bytes: 6,
      alineacion: 1,
      propios: 6,
      vacios: [0, 2, 4].map((desde) => ({ tipo: 'E', desde })),
    });
  });

  it('una clase vacía mide un byte y no es dueña de ninguno', () => {
    for (const tipo of ['E', 'F']) {
      expect(formaDeMiembro(m('v', tipo), contexto)).toMatchObject({ bytes: 1, propios: 0, vacia: true });
    }
  });
});

describe('una unión a medio colocar', () => {
  it('guarda el bit más lejano al que ha llegado un dato, sea campo de bits o no', () => {
    const contexto = { lenguaje: 'c', entorno: [] } as const;
    const union: Agregado = {
      nombre: 'U',
      clase: 'union',
      miembros: [
        m('a', 'unsigned', { bits: 11 }),
        m('b', 'unsigned', { bits: 5 }),
        m('c', 'char'),
        m('d', 'short'),
        m('e', 'char'),
      ],
    };
    let parcial = empezar(union);
    const bits = union.miembros.map((miembro) => {
      parcial = colocarMiembro(parcial, miembro, union, contexto);
      return parcial.bits;
    });
    expect(bits).toEqual([11, 11, 11, 16, 16]);
    expect(parcial.colocados.map(({ desde, antes }) => [desde, antes])).toEqual(
      union.miembros.map(() => [0, 0]),
    );
  });
});
