import { describe, expect, it } from 'vitest';

import { type ClaseCpp, disponerClase, grupoDeTablas, type EntradaDeTabla } from './cpp.ts';

const forma: ClaseCpp = {
  nombre: 'Forma',
  bases: [],
  campos: [],
  virtuales: ['area'],
  puras: ['area'],
  destructorVirtual: 'antes',
};
const circulo: ClaseCpp = {
  nombre: 'Circulo',
  bases: ['Forma'],
  campos: [{ nombre: 'r', tipo: 'double' }],
  virtuales: ['area'],
};
const nombrado: ClaseCpp = {
  nombre: 'Nombrado',
  bases: [],
  campos: [{ nombre: 'id', tipo: 'long' }],
  virtuales: ['nombre'],
  destructorVirtual: 'antes',
};
const pato: ClaseCpp = {
  nombre: 'Pato',
  bases: ['Nombrado', 'Forma'],
  campos: [{ nombre: 'lado', tipo: 'double' }],
  virtuales: ['area', 'nombre'],
};

/** Una entrada en una palabra corta, para comparar tablas enteras de un vistazo. */
function corta(entrada: EntradaDeTabla): string {
  switch (entrada.tipo) {
    case 'desplazamiento':
      return String(entrada.valor);
    case 'tipo':
      return `ti ${entrada.clase}`;
    case 'funcion':
      return `${entrada.clase}::${entrada.funcion}${entrada.ajuste === 0 ? '' : ` ${entrada.ajuste}`}`;
    case 'destructor':
      return `${entrada.clase}::~${entrada.cual === 'completo' ? 'D1' : 'D0'}${entrada.ajuste === 0 ? '' : ` ${entrada.ajuste}`}`;
    case 'pura':
      return `pura ${entrada.funcion}`;
  }
}

describe('disponerClase, con las reglas de la ABI de C++ de Itanium', () => {
  it('pone el puntero a la tabla delante de los campos de una clase con funciones virtuales', () => {
    const disposicion = disponerClase([forma, circulo], 'Circulo');
    expect(disposicion).toMatchObject({ tamano: 16, alineacion: 8, basePrimaria: 'Forma' });
    expect(disposicion.punteros).toEqual([{ clase: 'Circulo', desplazamiento: 0 }]);
    expect(disposicion.campos).toEqual([
      { clase: 'Circulo', nombre: 'r', tipo: 'double', desplazamiento: 8, tamano: 8 },
    ]);
  });

  it('reutiliza el relleno del final de una base que no es un POD', () => {
    const animal: ClaseCpp = {
      nombre: 'Animal',
      bases: [],
      campos: [{ nombre: 'edad', tipo: 'int' }],
      virtuales: ['hablar'],
      destructorVirtual: 'antes',
    };
    const perro: ClaseCpp = {
      nombre: 'Perro',
      bases: ['Animal'],
      campos: [{ nombre: 'patas', tipo: 'int' }],
      virtuales: ['hablar'],
    };
    expect(disponerClase([animal], 'Animal')).toMatchObject({ tamano: 16, tamanoDeDatos: 12 });
    const disposicion = disponerClase([animal, perro], 'Perro');
    expect(disposicion.tamano).toBe(16);
    expect(disposicion.campos.map(({ nombre, desplazamiento }) => [nombre, desplazamiento])).toEqual([
      ['edad', 8],
      ['patas', 12],
    ]);
  });

  it('no toca el relleno de una base que es un POD y sí el de la que tiene constructor propio', () => {
    const campos = [
      { nombre: 'i', tipo: 'int' },
      { nombre: 'c', tipo: 'char' },
    ] as const;
    const pod: ClaseCpp = { nombre: 'P', bases: [], campos, virtuales: [] };
    const conConstructor: ClaseCpp = { ...pod, nombre: 'Q', constructorPropio: true };
    const hija = (base: string): ClaseCpp => ({
      nombre: 'H',
      bases: [base],
      campos: [{ nombre: 'x', tipo: 'char' }],
      virtuales: [],
    });
    expect(disponerClase([pod, hija('P')], 'H')).toMatchObject({ tamano: 12, tamanoDeDatos: 9 });
    expect(disponerClase([conConstructor, hija('Q')], 'H')).toMatchObject({ tamano: 8, tamanoDeDatos: 6 });
  });

  it('coloca la segunda base detrás de la primera, con su propio puntero a tabla', () => {
    const disposicion = disponerClase([forma, nombrado, pato], 'Pato');
    expect(disposicion.tamano).toBe(32);
    expect(disposicion.bases).toEqual([
      { clase: 'Nombrado', desplazamiento: 0 },
      { clase: 'Forma', desplazamiento: 16 },
    ]);
    expect(disposicion.punteros).toEqual([
      { clase: 'Pato', desplazamiento: 0 },
      { clase: 'Forma', desplazamiento: 16 },
    ]);
    expect(disposicion.campos.map(({ nombre, desplazamiento }) => [nombre, desplazamiento])).toEqual([
      ['id', 8],
      ['lado', 24],
    ]);
  });

  it('da un puntero a tabla propio a una clase dinámica cuya única base no lo es', () => {
    const pod: ClaseCpp = {
      nombre: 'P',
      bases: [],
      campos: [
        { nombre: 'i', tipo: 'int' },
        { nombre: 'c', tipo: 'char' },
      ],
      virtuales: [],
    };
    const dinamica: ClaseCpp = {
      nombre: 'D',
      bases: ['P'],
      campos: [{ nombre: 'x', tipo: 'char' }],
      virtuales: ['f'],
    };
    const disposicion = disponerClase([pod, dinamica], 'D');
    expect(disposicion.basePrimaria).toBeNull();
    expect(disposicion.bases).toEqual([{ clase: 'P', desplazamiento: 8 }]);
    expect(disposicion.tamano).toBe(24);
  });
});

describe('grupoDeTablas', () => {
  it('da a una clase con una sola base la cima, el tipo, los dos destructores y la función', () => {
    expect(grupoDeTablas([forma, circulo], 'Circulo').map((tabla) => tabla.entradas.map(corta))).toEqual([
      ['0', 'ti Circulo', 'Circulo::~D1', 'Circulo::~D0', 'Circulo::area'],
    ]);
  });

  it('marca como pura la función que nadie ha escrito todavía', () => {
    expect(grupoDeTablas([forma], 'Forma')[0]?.entradas.map(corta)).toEqual([
      '0',
      'ti Forma',
      'Forma::~D1',
      'Forma::~D0',
      'pura area',
    ]);
  });

  it('añade una tabla secundaria con ajustes para la segunda base', () => {
    const grupo = grupoDeTablas([forma, nombrado, pato], 'Pato');
    expect(grupo.map(({ clase, desplazamiento }) => [clase, desplazamiento])).toEqual([
      ['Pato', 0],
      ['Forma', 16],
    ]);
    expect(grupo.map((tabla) => tabla.entradas.map(corta))).toEqual([
      ['0', 'ti Pato', 'Pato::~D1', 'Pato::~D0', 'Pato::nombre', 'Pato::area'],
      ['-16', 'ti Pato', 'Pato::~D1 -16', 'Pato::~D0 -16', 'Pato::area -16'],
    ]);
  });

  it('recorre las bases en el orden del grafo de herencia, saltándose las primarias', () => {
    const jerarquia: readonly ClaseCpp[] = [
      { nombre: 'X', bases: [], campos: [{ nombre: 'x', tipo: 'int' }], virtuales: ['fx'] },
      {
        nombre: 'Y',
        bases: [],
        campos: [{ nombre: 'y', tipo: 'int' }],
        virtuales: ['fy'],
        destructorVirtual: 'despues',
      },
      { nombre: 'Pp', bases: ['X', 'Y'], campos: [], virtuales: ['fy', 'fp'] },
      { nombre: 'Z', bases: [], campos: [], virtuales: ['fz'] },
      { nombre: 'C', bases: ['Pp', 'Z'], campos: [{ nombre: 'c', tipo: 'char' }], virtuales: ['fx', 'fz'] },
    ];
    expect(disponerClase(jerarquia, 'C')).toMatchObject({ tamano: 48 });
    expect(grupoDeTablas(jerarquia, 'C').map((tabla) => tabla.entradas.map(corta))).toEqual([
      ['0', 'ti C', 'C::fx', 'Pp::fy', 'Pp::fp', 'C::~D1', 'C::~D0', 'C::fz'],
      ['-16', 'ti C', 'Pp::fy -16', 'C::~D1 -16', 'C::~D0 -16'],
      ['-32', 'ti C', 'C::fz -32'],
    ]);
  });

  it('no da tabla a una clase sin funciones virtuales', () => {
    expect(grupoDeTablas([{ nombre: 'P', bases: [], campos: [], virtuales: [] }], 'P')).toEqual([]);
  });
});

describe('errores de quien describe la jerarquía', () => {
  it('rechaza una clase que no existe o una base que se repite', () => {
    expect(() => disponerClase([], 'Nadie')).toThrow(RangeError);
    expect(() =>
      disponerClase(
        [
          { nombre: 'A', bases: [], campos: [{ nombre: 'a', tipo: 'int' }], virtuales: [] },
          { nombre: 'B', bases: ['A'], campos: [], virtuales: [] },
          { nombre: 'C', bases: ['A', 'B'], campos: [], virtuales: [] },
        ],
        'C',
      ),
    ).toThrow(RangeError);
  });
});
