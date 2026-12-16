import { describe, expect, it } from 'vitest';
import { claveDe, congelar, copiar, defectosDeDatoPlano } from './datos.ts';

class Punto {
  readonly x: number;
  constructor(x: number) {
    this.x = x;
  }
}

describe('clave canónica de un dato plano', () => {
  it('no depende del orden en que se escribieron las propiedades', () => {
    expect(claveDe({ a: 1, b: { c: [1, 2], d: 'x' } })).toBe(claveDe({ b: { d: 'x', c: [1, 2] }, a: 1 }));
  });

  it.each([
    ['un número y su texto', 1, '1'],
    ['nulo e indefinido', null, undefined],
    ['una lista vacía y un objeto vacío', [], {}],
    ['una propiedad indefinida y su ausencia', { a: undefined }, {}],
    ['cero y menos cero', 0, -0],
    ['el orden de una lista', [1, 2], [2, 1]],
    ['un entero grande y un número', 1n, 1],
    ['un booleano y su texto', true, 'true'],
    ['un texto con comillas y dos textos', ['a","b'], ['a', 'b']],
    ['una clave con comillas y dos claves', { 'a":1,"b': 2 }, { a: 1, b: 2 }],
    ['infinito y su texto', Number.POSITIVE_INFINITY, 'Infinity'],
    ['una lista con un hueco y una más corta', [1, undefined], [1]],
  ])('distingue %s', (_, uno, otro) => {
    expect(claveDe(uno)).not.toBe(claveDe(otro));
  });

  it('NaN es igual a sí mismo, como en structuredClone', () => {
    expect(claveDe({ x: Number.NaN })).toBe(claveDe({ x: Number.NaN }));
  });

  it.each([
    ['una función', { f: () => 1 }, /«dato\.f» es una función/u],
    ['un Map', { m: new Map() }, /«dato\.m» es un Map/u],
    ['un Set', [new Set()], /«dato\[0\]» es un Set/u],
    ['una fecha', { d: new Date(0) }, /«dato\.d» es un Date/u],
    ['un objeto de una clase', { p: new Punto(1) }, /«dato\.p» es un objeto de la clase Punto/u],
    ['un símbolo', { s: Symbol('s') }, /«dato\.s» es un símbolo/u],
  ])('no admite %s y dice dónde está', (_, valor, mensaje) => {
    expect(() => claveDe(valor)).toThrow(mensaje);
  });

  it('no admite ciclos', () => {
    const ciclo: { yo?: unknown } = {};
    ciclo.yo = ciclo;
    expect(() => claveDe(ciclo)).toThrow(/ciclo/u);
  });
});

describe('defectos de un dato plano', () => {
  it('un dato plano con todo lo que admite no tiene defectos', () => {
    const compartido = { valor: 1 };
    const sinPrototipo = { a: 1 };
    Reflect.setPrototypeOf(sinPrototipo, null);
    const dato = {
      texto: 'a',
      numero: -0,
      raro: [Number.NaN, Number.NEGATIVE_INFINITY],
      grande: 2n ** 64n,
      si: true,
      nada: null,
      falta: undefined,
      lista: [compartido, compartido],
      sinPrototipo,
    };
    expect(defectosDeDatoPlano(dato, 'estado')).toEqual([]);
  });

  it('dice dónde está cada cosa que no es un dato plano, de fuera adentro', () => {
    const conGetter = Object.defineProperty({}, 'calculado', { get: () => 1, enumerable: true });
    const defectos = defectosDeDatoPlano(
      {
        cola: new Map(),
        hilos: [{ alSalir: () => 0 }],
        bytes: new Uint8Array(4),
        reloj: new Date(0),
        [Symbol('oculto')]: 1,
        conGetter,
      },
      'estado',
    );
    expect(defectos).toEqual([
      '«estado» tiene una clave que es un símbolo',
      '«estado.cola» es un Map: usa una lista o un objeto',
      '«estado.hilos[0].alSalir» es una función: aquí solo caben datos',
      '«estado.bytes» es un Uint8Array: usa una lista de números',
      '«estado.reloj» es un Date: guarda el instante como número',
      '«estado.conGetter.calculado» se calcula al leerlo: guarda el valor',
    ]);
  });

  it('señala los ciclos sin quedarse dando vueltas', () => {
    const a: { b?: { a?: unknown } } = {};
    a.b = { a };
    expect(defectosDeDatoPlano(a, 'estado')).toEqual([
      '«estado.b.a» vuelve a contener «estado»: un dato plano no tiene ciclos',
    ]);
  });

  it('no deja pasar claves ocultas ni listas con propiedades sueltas', () => {
    const oculta = Object.defineProperty({ a: 1 }, 'b', { value: 2, enumerable: false });
    const lista = Object.assign([1, 2], { total: 3 });
    expect(defectosDeDatoPlano({ oculta, lista, 'clave rara': () => 0 }, 'estado')).toEqual([
      '«estado.oculta.b» no es enumerable y se perdería al copiarlo',
      '«estado.lista» es una lista con propiedades que no son posiciones',
      '«estado["clave rara"]» es una función: aquí solo caben datos',
    ]);
  });

  it('nombra la clase de un objeto que no es plano', () => {
    expect(defectosDeDatoPlano(new Punto(2), 'accion')).toEqual([
      '«accion» es un objeto de la clase Punto: usa un objeto literal',
    ]);
  });
});

describe('congelar', () => {
  it('congela en profundidad y devuelve el mismo dato', () => {
    const dato = { a: [{ b: 1 }], c: { d: [2] } };
    expect(congelar(dato)).toBe(dato);
    expect(Object.isFrozen(dato.a[0])).toBe(true);
    expect(Object.isFrozen(dato.c.d)).toBe(true);
    expect(Reflect.set(dato.c, 'd', 3)).toBe(false);
    expect(dato.c.d).toEqual([2]);
  });

  it('soporta ciclos y estructuras compartidas', () => {
    const compartido = { x: 1 };
    const ciclo: { yo?: unknown; otro: typeof compartido; mismo: typeof compartido } = {
      otro: compartido,
      mismo: compartido,
    };
    ciclo.yo = ciclo;
    expect(congelar(ciclo)).toBe(ciclo);
    expect(Object.isFrozen(compartido)).toBe(true);
  });

  it('deja como están los valores que no son objetos', () => {
    expect(congelar(3)).toBe(3);
    expect(congelar(null)).toBeNull();
  });
});

describe('copiar', () => {
  it('da un dato igual que no comparte nada con el original', () => {
    const original = { a: [{ b: 1 }, null], c: { d: 'x', e: undefined, f: 2n, g: -0 } };
    const copia = copiar(original);
    expect(claveDe(copia)).toBe(claveDe(original));
    expect(copia).not.toBe(original);
    expect(copia.a).not.toBe(original.a);
    expect(copia.a[0]).not.toBe(original.a[0]);
    expect(copia.c).not.toBe(original.c);
    expect(Object.isFrozen(copiar(congelar({ h: [1] })).h)).toBe(false);
  });
});
