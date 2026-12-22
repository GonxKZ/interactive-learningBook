/**
 * Las cajas del libro, cada una hecha con las anteriores: del inversor de dos transistores a la ALU.
 *
 * Los puertos se llaman siempre igual: `a`, `b` y `c` son entradas, `s` es la salida y, en las cajas que
 * suman, `acarreo`. En las de varios bits el número dice la cifra, y la 0 es la que menos pesa.
 */
import type { Cable, Caja, Cajon, PiezaPuesta, Tablero } from './red.ts';

/** Cada red es una lista de terminales unidos entre sí, separados por espacios. */
export const cablear = (redes: readonly string[]): readonly Cable[] =>
  redes.flatMap((red) => {
    const [primero = '', ...resto] = red.split(' ');
    return resto.map((terminal): Cable => [primero, terminal]);
  });

export function tablero(
  puertos: string,
  piezas: Readonly<Record<string, readonly [clase: string, columna: number, fila: number]>>,
  redes: readonly string[],
): Tablero {
  const [entradas = '', salidas = ''] = puertos.split(' → ');
  return {
    entradas: entradas.split(' '),
    salidas: salidas.split(' '),
    piezas: Object.entries(piezas).map(([id, [clase, ...en]]): PiezaPuesta => ({ id, clase, en })),
    cables: cablear(redes),
  };
}

const caja = <Id extends string>(id: Id, nombre: string, contenido: Tablero): Caja & { readonly id: Id } => ({
  id,
  nombre,
  tablero: contenido,
});

export const hasta = (n: number): readonly number[] => Array.from({ length: n }, (_, i) => i);
export const cifras = (letra: string, n: number): string =>
  hasta(n)
    .map((i) => `${letra}${i}`)
    .join(' ');

/** `n` sumadores completos en fila: el acarreo que sale de cada uno entra en el siguiente. */
export function enCascada(n: number): Tablero {
  return tablero(
    `${cifras('a', n)} ${cifras('b', n)} entra → ${cifras('s', n)} sale`,
    Object.fromEntries(hasta(n).map((i) => [`suma-${i}`, ['sumador-completo', 2 * (n - i), 2]])),
    hasta(n).flatMap((i) => [
      `a${i} suma-${i}/a`,
      `b${i} suma-${i}/b`,
      `s${i} suma-${i}/s`,
      i === 0 ? 'entra suma-0/c' : `suma-${i - 1}/acarreo suma-${i}/c`,
      ...(i === n - 1 ? [`sale suma-${i}/acarreo`] : []),
    ]),
  );
}

export const BIBLIOTECA = {
  no: caja(
    'no',
    'NO',
    tablero('a → s', { p: ['pmos', 2, 1], n: ['nmos', 2, 3] }, [
      'a p/mando n/mando',
      'vdd p/arriba',
      's p/abajo n/arriba',
      'gnd n/abajo',
    ]),
  ),
  /** Un inversor con un solo transistor: la resistencia sube la salida y el nMOS la baja a la fuerza. */
  'no-con-resistencia': caja(
    'no-con-resistencia',
    'NO con resistencia',
    tablero('a → s', { r: ['resistencia', 2, 1], n: ['nmos', 2, 3] }, [
      'a n/mando',
      'vdd r/arriba',
      's r/abajo n/arriba',
      'gnd n/abajo',
    ]),
  ),
  nand: caja(
    'nand',
    'NAND',
    tablero('a b → s', { p1: ['pmos', 2, 1], p2: ['pmos', 4, 1], n1: ['nmos', 3, 3], n2: ['nmos', 3, 4] }, [
      'a p1/mando n1/mando',
      'b p2/mando n2/mando',
      'vdd p1/arriba p2/arriba',
      's p1/abajo p2/abajo n1/arriba',
      'n1/abajo n2/arriba',
      'gnd n2/abajo',
    ]),
  ),
  nor: caja(
    'nor',
    'NOR',
    tablero('a b → s', { p1: ['pmos', 3, 1], p2: ['pmos', 3, 2], n1: ['nmos', 2, 4], n2: ['nmos', 4, 4] }, [
      'a p1/mando n1/mando',
      'b p2/mando n2/mando',
      'vdd p1/arriba',
      'p1/abajo p2/arriba',
      's p2/abajo n1/arriba n2/arriba',
      'gnd n1/abajo n2/abajo',
    ]),
  ),
  y: caja(
    'y',
    'Y',
    tablero('a b → s', { puerta: ['nand', 2, 2], inversor: ['no', 4, 2] }, [
      'a puerta/a',
      'b puerta/b',
      'puerta/s inversor/a',
      's inversor/s',
    ]),
  ),
  o: caja(
    'o',
    'O',
    tablero('a b → s', { puerta: ['nor', 2, 2], inversor: ['no', 4, 2] }, [
      'a puerta/a',
      'b puerta/b',
      'puerta/s inversor/a',
      's inversor/s',
    ]),
  ),
  /** El intento de hacer una Y con cuatro transistores poniendo cada uno donde no debe. */
  'y-al-reves': caja(
    'y-al-reves',
    'Y del revés',
    tablero('a b → s', { n1: ['nmos', 3, 1], n2: ['nmos', 3, 2], p1: ['pmos', 2, 4], p2: ['pmos', 4, 4] }, [
      'a n1/mando p1/mando',
      'b n2/mando p2/mando',
      'vdd n1/arriba',
      'n1/abajo n2/arriba',
      's n2/abajo p1/arriba p2/arriba',
      'gnd p1/abajo p2/abajo',
    ]),
  ),
  xor: caja(
    'xor',
    'O exclusiva',
    tablero(
      'a b → s',
      {
        'nand-1': ['nand', 2, 2],
        'nand-2': ['nand', 4, 1],
        'nand-3': ['nand', 4, 3],
        'nand-4': ['nand', 6, 2],
      },
      [
        'a nand-1/a nand-2/a',
        'b nand-1/b nand-3/b',
        'nand-1/s nand-2/b nand-3/a',
        'nand-2/s nand-4/a',
        'nand-3/s nand-4/b',
        's nand-4/s',
      ],
    ),
  ),
  /** La O exclusiva con una toma en su primera puerta, que ya había calculado el acarreo negado. */
  mitad: caja(
    'mitad',
    'Media suma',
    tablero(
      'a b → s sin-acarreo',
      {
        'nand-1': ['nand', 2, 2],
        'nand-2': ['nand', 4, 1],
        'nand-3': ['nand', 4, 3],
        'nand-4': ['nand', 6, 2],
      },
      [
        'a nand-1/a nand-2/a',
        'b nand-1/b nand-3/b',
        'nand-1/s nand-2/b nand-3/a sin-acarreo',
        'nand-2/s nand-4/a',
        'nand-3/s nand-4/b',
        's nand-4/s',
      ],
    ),
  ),
  semisumador: caja(
    'semisumador',
    'Semisumador',
    tablero('a b → s acarreo', { mitad: ['mitad', 2, 2], inversor: ['no', 4, 3] }, [
      'a mitad/a',
      'b mitad/b',
      's mitad/s',
      'mitad/sin-acarreo inversor/a',
      'acarreo inversor/s',
    ]),
  ),
  'sumador-completo': caja(
    'sumador-completo',
    'Sumador completo',
    tablero('a b c → s acarreo', { m1: ['mitad', 2, 2], m2: ['mitad', 4, 2], junta: ['nand', 6, 3] }, [
      'a m1/a',
      'b m1/b',
      'm1/s m2/a',
      'c m2/b',
      's m2/s',
      'm1/sin-acarreo junta/a',
      'm2/sin-acarreo junta/b',
      'acarreo junta/s',
    ]),
  ),
  /**
   * Junta dos grupos de cifras seguidos, el 1 encima del 0. Entre los dos sacan un acarreo si lo saca el
   * de arriba, o si el de abajo lo saca y el de arriba lo deja pasar; y lo dejan pasar si lo dejan los dos.
   */
  funde: caja(
    'funde',
    'Fundir dos grupos',
    tablero(
      'g1 p1 g0 p0 → g p',
      {
        inversor: ['no', 2, 1],
        pasa: ['nand', 2, 2],
        genera: ['nand', 4, 1],
        ambos: ['nand', 2, 4],
        propaga: ['no', 4, 4],
      },
      [
        'g1 inversor/a',
        'p1 pasa/a ambos/a',
        'g0 pasa/b',
        'p0 ambos/b',
        'inversor/s genera/a',
        'pasa/s genera/b',
        'g genera/s',
        'ambos/s propaga/a',
        'p propaga/s',
      ],
    ),
  ),
  /** El acarreo que sale de un grupo: el que saca él, o el que le entra si lo deja pasar. */
  lleva: caja(
    'lleva',
    'Llevar el acarreo',
    tablero('g p c → s', { inversor: ['no', 2, 1], pasa: ['nand', 2, 3], junta: ['nand', 4, 2] }, [
      'g inversor/a',
      'p pasa/a',
      'c pasa/b',
      'inversor/s junta/a',
      'pasa/s junta/b',
      's junta/s',
    ]),
  ),
  /** Si `elige` es 0 pasa `a`; si es 1, pasa `b`. */
  'mux-2': caja(
    'mux-2',
    'Multiplexor de 2',
    tablero(
      'a b elige → s',
      { inversor: ['no', 2, 3], pa: ['nand', 4, 1], pb: ['nand', 4, 3], junta: ['nand', 6, 2] },
      [
        'elige inversor/a pb/b',
        'a pa/a',
        'inversor/s pa/b',
        'b pb/a',
        'pa/s junta/a',
        'pb/s junta/b',
        's junta/s',
      ],
    ),
  ),
  'mux-4': caja(
    'mux-4',
    'Multiplexor de 4',
    tablero(
      'd0 d1 d2 d3 elige0 elige1 → s',
      { bajo: ['mux-2', 2, 1], alto: ['mux-2', 2, 3], final: ['mux-2', 4, 2] },
      [
        'd0 bajo/a',
        'd1 bajo/b',
        'd2 alto/a',
        'd3 alto/b',
        'elige0 bajo/elige alto/elige',
        'bajo/s final/a',
        'alto/s final/b',
        'elige1 final/elige',
        's final/s',
      ],
    ),
  ),
  'decodificador-2': caja(
    'decodificador-2',
    'Decodificador de 2 a 4',
    tablero(
      'a0 a1 → s0 s1 s2 s3',
      {
        'niega-0': ['no', 2, 1],
        'niega-1': ['no', 2, 3],
        'sale-0': ['y', 4, 1],
        'sale-1': ['y', 4, 2],
        'sale-2': ['y', 4, 3],
        'sale-3': ['y', 4, 4],
      },
      [
        'a0 niega-0/a sale-1/a sale-3/a',
        'a1 niega-1/a sale-2/b sale-3/b',
        'niega-0/s sale-0/a sale-2/a',
        'niega-1/s sale-0/b sale-1/b',
        's0 sale-0/s',
        's1 sale-1/s',
        's2 sale-2/s',
        's3 sale-3/s',
      ],
    ),
  ),
  /** 1 si las cuatro entradas son 0: dos NOR y una Y, porque una NOR de cuatro pondría cuatro pMOS en fila. */
  'cero-4': caja(
    'cero-4',
    'Detector de cero',
    tablero('a0 a1 a2 a3 → s', { bajo: ['nor', 2, 1], alto: ['nor', 2, 3], junta: ['y', 4, 2] }, [
      'a0 bajo/a',
      'a1 bajo/b',
      'a2 alto/a',
      'a3 alto/b',
      'bajo/s junta/a',
      'alto/s junta/b',
      's junta/s',
    ]),
  ),
  /** 1 si `a` y `b` son iguales: una XOR por cifra que señala las diferencias y un detector de cero. */
  'iguales-4': caja(
    'iguales-4',
    'Comparador de igualdad',
    tablero(
      'a0 a1 a2 a3 b0 b1 b2 b3 → s',
      {
        x0: ['xor', 2, 1],
        x1: ['xor', 2, 2],
        x2: ['xor', 2, 3],
        x3: ['xor', 2, 4],
        final: ['cero-4', 4, 2],
      },
      [...hasta(4).flatMap((i) => [`a${i} x${i}/a`, `b${i} x${i}/b`, `x${i}/s final/a${i}`]), 's final/s'],
    ),
  ),
  'sumador-4': caja('sumador-4', 'Sumador de 4 bits', enCascada(4)),
  'sumador-8': caja('sumador-8', 'Sumador de 8 bits', enCascada(8)),
  /** Con `resta` a 1 invierte `b` y mete ese mismo 1 como acarreo de entrada. */
  'sumador-restador-4': caja(
    'sumador-restador-4',
    'Sumador y restador de 4 bits',
    tablero(
      'a0 a1 a2 a3 b0 b1 b2 b3 resta → s0 s1 s2 s3 sale desborda',
      {
        x0: ['xor', 8, 1],
        x1: ['xor', 6, 1],
        x2: ['xor', 4, 1],
        x3: ['xor', 2, 1],
        'suma-0': ['sumador-completo', 8, 3],
        'suma-1': ['sumador-completo', 6, 3],
        'suma-2': ['sumador-completo', 4, 3],
        'suma-3': ['sumador-completo', 2, 3],
        aviso: ['xor', 1, 5],
      },
      [
        ...hasta(4).flatMap((i) => [
          `b${i} x${i}/a`,
          `x${i}/s suma-${i}/b`,
          `a${i} suma-${i}/a`,
          `s${i} suma-${i}/s`,
        ]),
        'resta x0/b x1/b x2/b x3/b suma-0/c',
        'suma-0/acarreo suma-1/c',
        'suma-1/acarreo suma-2/c',
        'suma-2/acarreo suma-3/c aviso/a',
        'suma-3/acarreo sale aviso/b',
        'desborda aviso/s',
      ],
    ),
  ),
  /** Desplaza a la izquierda de 0 a 3 posiciones: una capa mueve 1 y la otra mueve 2. */
  'desplazador-4': caja(
    'desplazador-4',
    'Desplazador de barril de 4 bits',
    tablero(
      'a0 a1 a2 a3 mueve0 mueve1 → s0 s1 s2 s3',
      Object.fromEntries(
        hasta(4).flatMap((i): readonly (readonly [string, readonly [string, number, number]])[] => [
          [`uno-${i}`, ['mux-2', 2 * (4 - i), 1]],
          [`dos-${i}`, ['mux-2', 2 * (4 - i), 3]],
        ]),
      ),
      [
        ...hasta(4).flatMap((i) => [
          `a${i} uno-${i}/a`,
          i === 0 ? 'gnd uno-0/b' : `a${i - 1} uno-${i}/b`,
          `uno-${i}/s dos-${i}/a`,
          i < 2 ? `gnd dos-${i}/b` : `uno-${i - 2}/s dos-${i}/b`,
          `s${i} dos-${i}/s`,
        ]),
        'mueve0 uno-0/elige uno-1/elige uno-2/elige uno-3/elige',
        'mueve1 dos-0/elige dos-1/elige dos-2/elige dos-3/elige',
      ],
    ),
  ),
  /**
   * Una cifra de la ALU. Hace siempre las tres cuentas, la suma, la Y y la O, y un multiplexor deja pasar una:
   * 00 suma, 01 resta, 10 Y, 11 O. Para restar basta que `op0` invierta `b`.
   */
  'alu-1': caja(
    'alu-1',
    'Una cifra de la ALU',
    tablero(
      'a b c op0 op1 → s acarreo',
      {
        invierte: ['xor', 2, 1],
        suma: ['sumador-completo', 4, 1],
        'hace-y': ['y', 4, 3],
        'hace-o': ['o', 4, 4],
        elige: ['mux-4', 6, 2],
      },
      [
        'a suma/a hace-y/a hace-o/a',
        'b invierte/a hace-y/b hace-o/b',
        'op0 invierte/b elige/elige0',
        'invierte/s suma/b',
        'c suma/c',
        'acarreo suma/acarreo',
        'suma/s elige/d0 elige/d1',
        'hace-y/s elige/d2',
        'hace-o/s elige/d3',
        'op1 elige/elige1',
        's elige/s',
      ],
    ),
  ),
  /** Cuatro cifras de ALU en cascada, con sus tres banderas. */
  'alu-4': caja(
    'alu-4',
    'ALU de 4 bits',
    tablero(
      'a0 a1 a2 a3 b0 b1 b2 b3 op0 op1 → s0 s1 s2 s3 cero acarreo desborda',
      {
        'cifra-0': ['alu-1', 8, 2],
        'cifra-1': ['alu-1', 6, 2],
        'cifra-2': ['alu-1', 4, 2],
        'cifra-3': ['alu-1', 2, 2],
        final: ['cero-4', 5, 4],
        aviso: ['xor', 1, 4],
      } as const,
      [
        ...hasta(4).flatMap((i) => [
          `a${i} cifra-${i}/a`,
          `b${i} cifra-${i}/b`,
          `s${i} cifra-${i}/s final/a${i}`,
        ]),
        'op0 cifra-0/op0 cifra-1/op0 cifra-2/op0 cifra-3/op0 cifra-0/c',
        'op1 cifra-0/op1 cifra-1/op1 cifra-2/op1 cifra-3/op1',
        'cifra-0/acarreo cifra-1/c',
        'cifra-1/acarreo cifra-2/c',
        'cifra-2/acarreo cifra-3/c aviso/a',
        'cifra-3/acarreo acarreo aviso/b',
        'cero final/s',
        'desborda aviso/s',
      ],
    ),
  ),
} as const satisfies Cajon;
