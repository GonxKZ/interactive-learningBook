import { describe, expect, it } from 'vitest';
import { BIBLIOTECA } from './biblioteca.ts';
import {
  asentar,
  avanzar,
  bitDe,
  comoEsta,
  gastaEnReposo,
  sinTension,
  TENSIONES,
  type Lecturas,
} from './conduccion.ts';
import { aplanar, type PiezaPuesta, type Tablero } from './red.ts';

const ALTO = TENSIONES.vdd;
const { umbral: UMBRAL } = TENSIONES;

const tablero = (
  piezas: readonly (readonly [string, PiezaPuesta['clase']])[],
  cables: Tablero['cables'],
  entradas: readonly string[] = ['a', 'b'],
): Tablero => ({
  entradas,
  salidas: ['s'],
  piezas: piezas.map(([id, clase], i) => ({ id, clase, en: [i, 0] })),
  cables,
});

function reposo(circuito: Tablero, entradas: Readonly<Record<string, number>>, desde?: Lecturas) {
  const red = aplanar(circuito, BIBLIOTECA);
  return asentar(red, entradas, desde ?? sinTension(red, entradas), 50);
}

const unNmos = tablero(
  [['n', 'nmos']],
  [
    ['a', 'n/mando'],
    ['b', 'n/arriba'],
    ['n/abajo', 's'],
  ],
);
const unPmos = tablero(
  [['p', 'pmos']],
  [
    ['a', 'p/mando'],
    ['b', 'p/arriba'],
    ['p/abajo', 's'],
  ],
);

describe('un interruptor suelto', () => {
  it('un nMOS con la puerta alta deja pasar un 0 entero', () => {
    expect(reposo(unNmos, { a: ALTO, b: 0 }).lecturas['s']).toEqual({ mv: 0, estado: 'alimentado' });
  });

  it('un nMOS con la puerta alta deja pasar un 1 recortado en su umbral', () => {
    expect(reposo(unNmos, { a: ALTO, b: ALTO }).lecturas['s']).toEqual({
      mv: ALTO - UMBRAL,
      estado: 'alimentado',
    });
  });

  it('un pMOS con la puerta baja deja pasar un 1 entero y un 0 que no baja del umbral', () => {
    expect(reposo(unPmos, { a: 0, b: ALTO }).lecturas['s']).toEqual({ mv: ALTO, estado: 'alimentado' });
    expect(reposo(unPmos, { a: 0, b: 0 }).lecturas['s']).toEqual({ mv: UMBRAL, estado: 'alimentado' });
  });

  it('cortado, deja la salida al aire', () => {
    expect(reposo(unNmos, { a: 0, b: 0 }).lecturas['s']).toEqual({ mv: null, estado: 'al-aire' });
    expect(reposo(unPmos, { a: ALTO, b: ALTO }).lecturas['s']).toEqual({ mv: null, estado: 'al-aire' });
  });

  it('justo en el umbral todavía no conduce', () => {
    expect(reposo(unNmos, { a: UMBRAL, b: 0 }).lecturas['s']?.estado).toBe('al-aire');
    expect(reposo(unNmos, { a: UMBRAL + 1, b: 0 }).lecturas['s']?.estado).toBe('alimentado');
    expect(reposo(unPmos, { a: ALTO - UMBRAL, b: ALTO }).lecturas['s']?.estado).toBe('al-aire');
    expect(reposo(unPmos, { a: ALTO - UMBRAL - 1, b: ALTO }).lecturas['s']?.estado).toBe('alimentado');
  });

  it('un contacto de relé no recorta nada', () => {
    const contacto = (clase: 'trabajo' | 'reposo'): Tablero => ({
      ...unNmos,
      piezas: [{ id: 'n', clase, en: [0, 0] }],
    });
    expect(reposo(contacto('trabajo'), { a: ALTO, b: ALTO }).lecturas['s']?.mv).toBe(ALTO);
    expect(reposo(contacto('trabajo'), { a: 0, b: ALTO }).lecturas['s']?.estado).toBe('al-aire');
    expect(reposo(contacto('reposo'), { a: 0, b: 0 }).lecturas['s']?.mv).toBe(0);
    expect(reposo(contacto('reposo'), { a: ALTO, b: 0 }).lecturas['s']?.estado).toBe('al-aire');
  });
});

describe('un nodo al aire', () => {
  it('conserva la carga que tenía', () => {
    const antes = reposo(unNmos, { a: ALTO, b: 0 });
    const despues = reposo(unNmos, { a: 0, b: ALTO }, antes.lecturas);
    expect(despues.lecturas['s']).toEqual({ mv: 0, estado: 'al-aire' });
  });

  it('si se junta con otro que guardaba otra cosa, ya no se sabe qué hay', () => {
    const dosNodos = tablero(
      [
        ['x', 'trabajo'],
        ['y', 'trabajo'],
        ['z', 'trabajo'],
      ],
      [
        ['a', 'x/mando'],
        ['vdd', 'x/arriba'],
        ['x/abajo', 's'],
        ['a', 'y/mando'],
        ['gnd', 'y/arriba'],
        ['y/abajo', 'z/abajo'],
        ['b', 'z/mando'],
        ['s', 'z/arriba'],
      ],
    );
    const cargados = reposo(dosNodos, { a: ALTO, b: 0 });
    const aislados = reposo(dosNodos, { a: 0, b: 0 }, cargados.lecturas);
    expect(aislados.lecturas['s']).toEqual({ mv: ALTO, estado: 'al-aire' });
    expect(reposo(dosNodos, { a: 0, b: ALTO }, aislados.lecturas).lecturas['s']).toEqual({
      mv: null,
      estado: 'al-aire',
    });
  });
});

describe('un cortocircuito', () => {
  const pelea = tablero(
    [
      ['arriba', 'trabajo'],
      ['abajo', 'trabajo'],
    ],
    [
      ['a', 'arriba/mando'],
      ['vdd', 'arriba/arriba'],
      ['arriba/abajo', 's'],
      ['b', 'abajo/mando'],
      ['s', 'abajo/arriba'],
      ['abajo/abajo', 'gnd'],
    ],
  );

  it('se ve cuando la alimentación y tierra llegan al mismo nodo', () => {
    expect(reposo(pelea, { a: ALTO, b: ALTO }).lecturas['s']).toEqual({ mv: null, estado: 'en-corto' });
    expect(reposo(pelea, { a: ALTO, b: 0 }).lecturas['s']?.estado).toBe('alimentado');
  });

  it('un inversor con la entrada a medio camino tiene los dos transistores conduciendo', () => {
    const { lecturas } = reposo(BIBLIOTECA.no.tablero, { a: ALTO / 2 });
    expect(lecturas['s']?.estado).toBe('en-corto');
  });

  /** Con 1,9 V en un mando, el nMOS solo sube la salida hasta 1,2 V y el pMOS solo la baja hasta 2,6 V. */
  it.each([
    ['si ya estaba entre los dos topes, se queda donde estaba', 1500, 1500],
    ['si estaba por debajo, sube hasta donde llega el nMOS', 0, 1200],
    ['si estaba por encima, baja hasta donde llega el pMOS', ALTO, 2600],
  ])('no lo hay si ninguno de los dos lados puede vencer al otro: %s', (_, antes, queda) => {
    const red = aplanar(BIBLIOTECA['y-al-reves'].tablero, BIBLIOTECA);
    const entradas = { a: 1900, b: ALTO };
    const desde = { ...sinTension(red, entradas), s: { mv: antes, estado: 'alimentado' } } as const;
    const { lecturas } = asentar(red, entradas, desde, 50);
    expect(lecturas['s']).toEqual({ mv: queda, estado: 'al-aire' });
    expect(gastaEnReposo(red, lecturas)).toBe(false);
  });

  it('ni se sabe qué queda si tampoco se sabía lo que había', () => {
    const { lecturas } = reposo(BIBLIOTECA['y-al-reves'].tablero, { a: 1900, b: ALTO });
    expect(lecturas['s']).toEqual({ mv: null, estado: 'al-aire' });
  });
});

describe('una puerta que no se sabe qué hace', () => {
  it('contagia la duda a lo que gobierna', () => {
    const { lecturas } = reposo(BIBLIOTECA.y.tablero, { a: ALTO });
    expect(lecturas['s']).toEqual({ mv: null, estado: 'alimentado' });
  });

  it('pero no a lo que ya está decidido sin ella: una NAND con una entrada a 0 da 1', () => {
    const { lecturas } = reposo(BIBLIOTECA.nand.tablero, { a: 0 });
    expect(lecturas['s']).toEqual({ mv: ALTO, estado: 'alimentado' });
  });
});

describe('bitDe', () => {
  it.each([
    [0, 0],
    [1300, 0],
    [1301, null],
    [1999, null],
    [2000, 1],
    [3300, 1],
  ])('%i mV se lee como %s', (mv, bit) => {
    expect(bitDe({ mv, estado: 'alimentado' })).toBe(bit);
  });

  it('en corto o sin tensión conocida no hay bit', () => {
    expect(bitDe({ mv: null, estado: 'en-corto' })).toBeNull();
    expect(bitDe({ mv: null, estado: 'al-aire' })).toBeNull();
    expect(bitDe(undefined)).toBeNull();
  });
});

describe('una resistencia', () => {
  const conCarga = tablero(
    [
      ['q', 'trabajo'],
      ['r', 'resistencia'],
    ],
    [
      ['a', 'q/mando'],
      ['vdd', 'q/arriba'],
      ['q/abajo', 's'],
      ['s', 'r/arriba'],
      ['r/abajo', 'gnd'],
    ],
  );

  it('sujeta un punto del que nadie más tira', () => {
    expect(reposo(conCarga, { a: 0 }).lecturas['s']).toEqual({ mv: 0, estado: 'alimentado' });
  });

  it('pierde contra cualquier interruptor que conduzca', () => {
    expect(reposo(conCarga, { a: ALTO }).lecturas['s']).toEqual({ mv: ALTO, estado: 'alimentado' });
  });

  it('no opina mientras no se sepa si alguien tira más fuerte', () => {
    expect(reposo(conCarga, {}).lecturas['s']).toEqual({ mv: null, estado: 'alimentado' });
  });

  it('dos que tiran cada una hacia un lado dejan el punto a medias', () => {
    const divisor = tablero(
      [
        ['r1', 'resistencia'],
        ['r2', 'resistencia'],
      ],
      [
        ['vdd', 'r1/arriba'],
        ['r1/abajo', 's'],
        ['s', 'r2/arriba'],
        ['r2/abajo', 'gnd'],
      ],
    );
    expect(reposo(divisor, {}).lecturas['s']).toEqual({ mv: null, estado: 'en-corto' });
  });
});

describe('gastaEnReposo', () => {
  const gasta = (circuito: Tablero, entradas: Readonly<Record<string, number>>): boolean => {
    const red = aplanar(circuito, BIBLIOTECA);
    return gastaEnReposo(red, asentar(red, entradas, sinTension(red, entradas), 50).lecturas);
  };

  it('un inversor CMOS no une nunca la alimentación con tierra', () => {
    expect(gasta(BIBLIOTECA.no.tablero, { a: 0 })).toBe(false);
    expect(gasta(BIBLIOTECA.no.tablero, { a: ALTO })).toBe(false);
  });

  it('con una resistencia arriba, gasta todo el tiempo que la salida está a 0', () => {
    const { tablero: conResistencia } = BIBLIOTECA['no-con-resistencia'];
    expect(gasta(conResistencia, { a: 0 })).toBe(false);
    expect(gasta(conResistencia, { a: ALTO })).toBe(true);
  });

  it('y un inversor con la entrada a medias también gasta', () => {
    expect(gasta(BIBLIOTECA.no.tablero, { a: ALTO / 2 })).toBe(true);
  });

  it('un interruptor averiado cuenta como está, no como le mandan', () => {
    const red = aplanar(BIBLIOTECA.no.tablero, BIBLIOTECA);
    const averias = { n: 'cerrado' } as const;
    const { lecturas } = asentar(red, { a: 0 }, sinTension(red, { a: 0 }), 10, averias);
    expect(gastaEnReposo(red, lecturas, averias)).toBe(true);
  });
});

describe('avanzar', () => {
  it('da un solo paso: cada puerta contesta a lo que veía antes', () => {
    const red = aplanar(BIBLIOTECA.y.tablero, BIBLIOTECA);
    const inicio = asentar(red, { a: 0, b: ALTO }, sinTension(red, { a: 0, b: ALTO }), 20).lecturas;
    const uno = avanzar(red, { a: ALTO, b: ALTO }, { ...inicio, a: { mv: ALTO, estado: 'alimentado' } });
    expect(bitDe(uno['puerta/s'])).toBe(0);
    expect(bitDe(uno['s'])).toBe(0);
    const dos = avanzar(red, { a: ALTO, b: ALTO }, uno);
    expect(bitDe(dos['s'])).toBe(1);
  });

  it('un anillo de tres inversores no se queda quieto nunca', () => {
    const anillo: Tablero = {
      entradas: ['a'],
      salidas: ['s'],
      piezas: [
        { id: 'nand', clase: 'nand', en: [0, 0] },
        { id: 'x', clase: 'no', en: [1, 0] },
        { id: 'y', clase: 'no', en: [2, 0] },
      ],
      cables: [
        ['a', 'nand/a'],
        ['nand/s', 'x/a'],
        ['x/s', 'y/a'],
        ['y/s', 'nand/b'],
        ['nand/s', 's'],
      ],
    };
    const red = aplanar(anillo, BIBLIOTECA);
    const quieto = asentar(red, { a: 0 }, sinTension(red, { a: 0 }), 50);
    expect(quieto.estable).toBe(true);
    expect(asentar(red, { a: ALTO }, quieto.lecturas, 50)).toMatchObject({ estable: false, pasos: 50 });
  });

  it('cuenta cuántos pasos tarda en quedarse quieto', () => {
    const red = aplanar(BIBLIOTECA.y.tablero, BIBLIOTECA);
    const inicio = asentar(red, { a: 0, b: ALTO }, sinTension(red, { a: 0, b: ALTO }), 20).lecturas;
    expect(asentar(red, { a: ALTO, b: ALTO }, inicio, 20)).toMatchObject({ estable: true, pasos: 2 });
  });
});

describe('comoEsta', () => {
  it('dice si un interruptor conduce, está cortado o no se sabe', () => {
    const red = aplanar(BIBLIOTECA.no.tablero, BIBLIOTECA);
    const { lecturas } = asentar(red, { a: 0 }, sinTension(red, { a: 0 }), 10);
    const [p, n] = red.interruptores;
    if (p === undefined || n === undefined) throw new Error('faltan interruptores');
    expect(comoEsta(p, lecturas)).toBe('conduce');
    expect(comoEsta(n, lecturas)).toBe('cortado');
    expect(comoEsta(n, {})).toBe('no-se-sabe');
  });

  it('un interruptor averiado no hace caso a su puerta', () => {
    const red = aplanar(BIBLIOTECA.no.tablero, BIBLIOTECA);
    const averias = { p: 'abierto', n: 'cerrado' } as const;
    const { lecturas } = asentar(red, { a: 0 }, sinTension(red, { a: 0 }), 10, averias);
    expect(lecturas['s']).toEqual({ mv: 0, estado: 'alimentado' });
    const [p, n] = red.interruptores;
    if (p === undefined || n === undefined) throw new Error('faltan interruptores');
    expect(comoEsta(p, lecturas, averias)).toBe('cortado');
    expect(comoEsta(n, lecturas, averias)).toBe('conduce');
  });
});
