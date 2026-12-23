import { describe, expect, it } from 'vitest';
import { BIBLIOTECA } from './biblioteca.ts';
import { aplanar, defectosDeTablero, GND, VDD, type Cajon, type Tablero } from './red.ts';

const INVERSOR: Tablero = {
  entradas: ['a'],
  salidas: ['s'],
  piezas: [
    { id: 'p', clase: 'pmos', en: [2, 1] },
    { id: 'n', clase: 'nmos', en: [2, 3] },
  ],
  cables: [
    ['a', 'p/mando'],
    ['a', 'n/mando'],
    ['vdd', 'p/arriba'],
    ['p/abajo', 's'],
    ['n/arriba', 's'],
    ['n/abajo', 'gnd'],
  ],
};

describe('aplanar', () => {
  it('junta en un mismo nodo todo lo que une un cable', () => {
    const red = aplanar(INVERSOR, {});
    expect(red.interruptores).toEqual([
      { id: 'p', clase: 'pmos', mando: 'a', arriba: VDD, abajo: 's' },
      { id: 'n', clase: 'nmos', mando: 'a', arriba: 's', abajo: GND },
    ]);
    expect(red.nodos).toEqual([VDD, GND, 'a', 's']);
    expect(red.nodoDe['n/arriba']).toBe('s');
  });

  it('un terminal que nadie ha cableado tiene su propio nodo', () => {
    const red = aplanar({ ...INVERSOR, cables: INVERSOR.cables.slice(1) }, {});
    expect(red.interruptores[0]?.mando).toBe('p/mando');
    expect(red.nodos).toContain('p/mando');
  });

  it('abre las cajas hasta sus interruptores, y cada uno conserva el camino por el que se llega a él', () => {
    const cajon: Cajon = { no: { id: 'no', nombre: 'NO', tablero: INVERSOR } };
    const dos: Tablero = {
      entradas: ['a'],
      salidas: ['s'],
      piezas: [
        { id: 'primera', clase: 'no', en: [1, 1] },
        { id: 'segunda', clase: 'no', en: [3, 1] },
      ],
      cables: [
        ['a', 'primera/a'],
        ['primera/s', 'segunda/a'],
        ['segunda/s', 's'],
      ],
    };
    const red = aplanar(dos, cajon);
    expect(red.interruptores.map(({ id }) => id)).toEqual([
      'primera/p',
      'primera/n',
      'segunda/p',
      'segunda/n',
    ]);
    expect(red.interruptores[2]).toEqual({
      id: 'segunda/p',
      clase: 'pmos',
      mando: 'primera/s',
      arriba: VDD,
      abajo: 's',
    });
    expect(red.cajas.map(({ ruta, caja }) => [ruta, caja])).toEqual([
      ['primera', 'no'],
      ['segunda', 'no'],
    ]);
  });

  it('puede dejar cerradas las cajas que se le digan', () => {
    const red = aplanar(BIBLIOTECA.xor.tablero, BIBLIOTECA, new Set(['nand']));
    expect(red.interruptores).toEqual([]);
    expect(red.cajas).toHaveLength(4);
    expect(red.cajas[0]).toEqual({
      ruta: 'nand-1',
      caja: 'nand',
      cerrada: true,
      puertos: { a: 'a', b: 'b', s: 'nand-1/s' },
    });
  });

  it('aparta las resistencias, que no obedecen a nadie', () => {
    const red = aplanar(BIBLIOTECA['no-con-resistencia'].tablero, BIBLIOTECA);
    expect(red.interruptores.map(({ id }) => id)).toEqual(['n']);
    expect(red.resistencias).toEqual([{ id: 'r', arriba: VDD, abajo: 's' }]);
  });

  it('usa el nombre más corto y conocido para llamar a un nodo', () => {
    const red = aplanar(BIBLIOTECA['sumador-completo'].tablero, BIBLIOTECA);
    expect(red.nodoDe['m2/nand-4/s']).toBe('s');
    expect(red.nodoDe['m1/nand-1/a']).toBe('a');
    expect(red.nodoDe['m1/nand-4/s']).toBe('m1/s');
  });
});

describe('defectosDeTablero', () => {
  const con = (cambio: Partial<Tablero>): readonly string[] =>
    defectosDeTablero({ ...INVERSOR, ...cambio }, BIBLIOTECA);

  it('no encuentra ninguno en un tablero bien hecho', () => {
    expect(con({})).toEqual([]);
    for (const caja of Object.values(BIBLIOTECA))
      expect(defectosDeTablero(caja.tablero, BIBLIOTECA)).toEqual([]);
  });

  it('señala dos piezas con el mismo nombre', () => {
    expect(con({ piezas: [...INVERSOR.piezas, { id: 'p', clase: 'nmos', en: [5, 5] }] })).toEqual([
      'Hay dos cosas que se llaman «p»',
    ]);
  });

  it('señala una pieza que se llama como una entrada, una salida o la alimentación', () => {
    const [p, n] = INVERSOR.piezas;
    if (p === undefined || n === undefined) throw new Error('faltan piezas');
    expect(con({ piezas: [p, n, { id: 'vdd', clase: 'nmos', en: [5, 5] }] })).toEqual([
      'Hay dos cosas que se llaman «vdd»',
    ]);
  });

  it('señala una clase de pieza que no está en el cajón', () => {
    expect(con({ piezas: [...INVERSOR.piezas, { id: 'q', clase: 'raro', en: [5, 5] }] })).toEqual([
      'La pieza «q» es de una clase que no existe: «raro»',
    ]);
  });

  it('señala un cable que no llega a ningún terminal', () => {
    expect(con({ cables: [...INVERSOR.cables, ['a', 'n/puerta']] })).toEqual([
      'Un cable llega a «n/puerta», que no existe',
    ]);
  });

  it('señala un cable que une la alimentación con tierra, aunque sea dando un rodeo', () => {
    expect(con({ cables: [...INVERSOR.cables, ['vdd', 's'], ['s', 'gnd']] })).toEqual([
      'Los cables unen la alimentación con tierra',
    ]);
  });

  it('señala una entrada soldada a la alimentación, a tierra o a otra entrada', () => {
    expect(con({ cables: [...INVERSOR.cables, ['a', 'vdd']] })).toEqual([
      'La entrada «a» está unida a la alimentación',
    ]);
    expect(con({ cables: [...INVERSOR.cables, ['a', 'gnd']] })).toEqual([
      'La entrada «a» está unida a tierra',
    ]);
    expect(con({ entradas: ['a', 'b'], cables: [...INVERSOR.cables, ['a', 'b']] })).toEqual([
      'Las entradas «a» y «b» están unidas',
    ]);
  });

  it('señala una caja que se contiene a sí misma', () => {
    const cajon: Cajon = {
      bucle: {
        id: 'bucle',
        nombre: 'Bucle',
        tablero: {
          entradas: [],
          salidas: [],
          piezas: [{ id: 'otra', clase: 'bucle', en: [0, 0] }],
          cables: [],
        },
      },
    };
    const tablero: Tablero = {
      entradas: [],
      salidas: [],
      piezas: [{ id: 'x', clase: 'bucle', en: [0, 0] }],
      cables: [],
    };
    expect(defectosDeTablero(tablero, cajon)).toEqual(['La caja «bucle» se contiene a sí misma']);
  });
});
