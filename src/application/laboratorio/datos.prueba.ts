import { describe, expect, it } from 'vitest';
import { claveDe, congelar, copiar, defectosDeDatoPlano, esDatoPlano } from './datos.ts';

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
    ['dos booleanos distintos', true, false],
    ['un booleano falso y el texto vacío', false, ''],
    ['un booleano verdadero y el texto vacío', true, ''],
    ['dos enteros grandes distintos', 1n, 2n],
    ['un entero grande y el texto vacío', 1n, ''],
    ['nulo y texto vacío', null, ''],
    ['indefinido y texto vacío', undefined, ''],
    ['NaN y texto vacío', Number.NaN, ''],
    ['menos cero y texto vacío', -0, ''],
    ['dos números separados en una lista y uno pegado', [1, 2], [12]],
    ['dos propiedades en un objeto y una sola', { a: 1, b: 2 }, { a: 12 }],
  ])('distingue %s', (_, uno, otro) => {
    expect(claveDe(uno)).not.toBe(claveDe(otro));
  });

  it('distingue NaN de otros números y admite subobjetos compartidos sin ciclo', () => {
    expect(claveDe(Number.NaN)).not.toBe(claveDe(0));
    expect(claveDe(Number.NaN)).not.toBe(claveDe('NaN'));
    const compartido = { x: 1 };
    expect(claveDe([compartido, compartido])).toBe(claveDe([{ x: 1 }, { x: 1 }]));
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

  it('dice qué contiene un ciclo y desde dónde, aunque no empiece en la raíz', () => {
    const nodo: { hijos: unknown[] } = { hijos: [] };
    nodo.hijos.push({ 'el padre': nodo });
    expect(() => claveDe({ arbol: [0, nodo] })).toThrow(
      '«dato.arbol[1].hijos[0]["el padre"]» vuelve a contener «dato.arbol[1]»: un dato plano no tiene ciclos',
    );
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
    const anonima = class {
      readonly x = 1;
    };
    Reflect.defineProperty(anonima, 'name', { value: '' });
    expect(defectosDeDatoPlano(new anonima(), 'accion')).toEqual([
      '«accion» es un objeto de la clase desconocida: usa un objeto literal',
    ]);
  });

  it('detecta setters y propiedades numéricas que no son índices válidos de una lista', () => {
    const conSetter = Object.defineProperty({}, 'campo', { set: () => undefined, enumerable: true });
    expect(defectosDeDatoPlano(conSetter, 'estado')).toEqual([
      '«estado.campo» se calcula al leerlo: guarda el valor',
    ]);
    for (const rara of ['-1', '01', '1.5']) {
      const lista = [10, 20];
      Reflect.set(lista, rara, 99);
      expect(defectosDeDatoPlano(lista, 'lista')).toEqual([
        '«lista» es una lista con propiedades que no son posiciones',
      ]);
    }
    expect(defectosDeDatoPlano([10, 20], 'lista')).toEqual([]);
  });
});

describe('saber si un dato es plano', () => {
  const con = (clave: string, descripcion: PropertyDescriptor): object =>
    Object.defineProperty({ a: 1 }, clave, descripcion);

  it.each<[string, unknown]>([
    ['un número', 1],
    ['nulo', null],
    ['indefinido', undefined],
    ['un objeto sin prototipo', Object.create(null)],
    ['una lista con un hueco', Object.assign([1], { length: 3 })],
    ['dos veces el mismo objeto', [congelar({ x: 1 }), congelar({ x: 1 })]],
  ])('%s lo es', (_, dato) => {
    expect(esDatoPlano(dato)).toBe(true);
  });

  it.each<[string, unknown]>([
    ['una función', () => 1],
    ['un símbolo', Symbol('s')],
    ['un Map dentro de una lista', [[new Map()]]],
    ['una clave que es un símbolo', { [Symbol('s')]: 1 }],
    ['un valor calculado', con('b', { get: () => 1, enumerable: true })],
    ['un valor que solo se puede escribir', con('b', { set: () => undefined, enumerable: true })],
    ['una clave oculta', con('b', { value: 1, enumerable: false })],
    ['una lista con propiedades sueltas', Object.assign([1], { total: 1 })],
    ['algo que no lo es, detrás de algo que sí', { a: { b: 1 }, c: { d: () => 1 } }],
  ])('%s no lo es', (_, dato) => {
    expect(esDatoPlano(dato)).toBe(false);
    expect(esDatoPlano(dato)).toBe(false);
  });

  it('un ciclo no lo es, tampoco congelado', () => {
    const ciclo: { yo?: unknown } = {};
    ciclo.yo = [ciclo];
    expect(esDatoPlano(ciclo)).toBe(false);
    expect(esDatoPlano(congelar(ciclo))).toBe(false);
  });

  it('vuelve a mirar un objeto congelado si algo de dentro todavía puede cambiar', () => {
    const dentro: { valor: unknown } = { valor: 1 };
    const fuera = Object.freeze({ dentro });
    expect(esDatoPlano(fuera)).toBe(true);
    dentro.valor = new Map();
    expect(esDatoPlano(fuera)).toBe(false);
  });

  it('vuelve a mirar un dato que no está congelado', () => {
    const dato: { valor: unknown } = { valor: 1 };
    expect(esDatoPlano(dato)).toBe(true);
    dato.valor = () => 1;
    expect(esDatoPlano(dato)).toBe(false);
  });
});

describe('congelar', () => {
  it('deja como está una lista de bytes, que no se puede congelar', () => {
    const dato = { bytes: new Uint8Array([1, 2]), otro: { x: 1 } };
    expect(congelar(dato)).toBe(dato);
    expect(Object.isFrozen(dato.otro)).toBe(true);
    dato.bytes[0] = 9;
    expect([...dato.bytes]).toEqual([9, 2]);
  });

  it('congela lo nuevo que rodea a algo que ya estaba congelado', () => {
    const viejo = congelar({ a: { b: 1 } });
    const nuevo = congelar({ viejo, otro: { c: 1 } });
    expect(Object.isFrozen(nuevo)).toBe(true);
    expect(Object.isFrozen(nuevo.otro)).toBe(true);
  });

  it('congela lo de dentro aunque el objeto de fuera ya estuviera congelado', () => {
    const fuera = Object.freeze({ dentro: { x: 1 } });
    congelar(fuera);
    expect(Object.isFrozen(fuera.dentro)).toBe(true);
  });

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
    const fn = Object.assign(() => 1, { dato: { x: 1 } });
    congelar(fn);
    expect(Object.isFrozen(fn)).toBe(true);
    expect(Object.isFrozen(fn.dato)).toBe(true);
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
