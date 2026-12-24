/** Cada truco, operación a operación, con palabras de 32 bits. */

export type Truco = 'quitar' | 'aislar' | 'potencia' | 'byte-a-cero' | 'sin-el-no';

/** Lo que se calcula en un renglón. `v` son la palabra y los renglones de antes, en orden. */
export interface Operacion {
  readonly formula: string;
  /** Con qué renglón se compara para saber qué bits han cambiado. La palabra es el 0. */
  readonly contra: number;
  /** De qué renglones sale. */
  readonly usa: readonly number[];
  readonly queHace: string;
  /** Cuántos sitios se corre a la derecha la copia, si es de las que copian. */
  readonly sitios?: number;
  /** Si resta 1 a cada byte, y uno le puede pedir prestado al siguiente. */
  readonly porBytes?: true;
  readonly calcular: (v: readonly number[]) => number;
}

const UNOS = 0x01010101;
const ALTOS = 0x80808080;

/** En JavaScript las operaciones de bits dan números con signo, y aquí una palabra no lo tiene. */
const u32 = (valor: number): number => valor >>> 0;
const de = (v: readonly number[], lugar: number): number => v[lugar] ?? 0;

const RESTA_UNO: Operacion = {
  formula: 'x - 1',
  contra: 0,
  usa: [0],
  queHace: 'El 1 más bajo pasa a 0, y los ceros que tenía a la derecha pasan a 1.',
  calcular: (v) => u32(de(v, 0) - 1),
};

const copiar = (sitios: number, lugar: number): Operacion => ({
  formula: `v | v >> ${sitios}`,
  contra: lugar,
  usa: [lugar],
  sitios,
  queHace:
    sitios === 1
      ? 'Cada 1 se copia en el sitio de su derecha.'
      : `Todo lo que hay se copia ${sitios} sitios a la derecha.`,
  calcular: (v) => u32(de(v, lugar) | (de(v, lugar) >>> sitios)),
});

const RESTA_UN_UNO_A_CADA_BYTE: Operacion = {
  formula: 'x - unos',
  contra: 0,
  usa: [0],
  queHace:
    'Le resta 1 a cada byte. Si alguno vale 0, le pide prestado al de su izquierda y se queda en `ff`.',
  porBytes: true,
  calcular: (v) => u32(de(v, 0) - UNOS),
};

const OPERACIONES: Readonly<Record<Truco, readonly Operacion[]>> = {
  quitar: [
    RESTA_UNO,
    {
      formula: 'x & (x - 1)',
      contra: 0,
      usa: [0, 1],
      queHace: 'Solo quedan los bits que eran 1 antes y después de restar.',
      calcular: (v) => u32(de(v, 0) & de(v, 1)),
    },
  ],
  aislar: [
    {
      formula: '~x',
      contra: 0,
      usa: [0],
      queHace: 'Se da la vuelta a todos los bits.',
      calcular: (v) => u32(~de(v, 0)),
    },
    {
      formula: '-x',
      contra: 0,
      usa: [1],
      queHace:
        'Sumar 1 deshace la vuelta desde la derecha hasta el 1 más bajo de `x`. A su izquierda sigue todo al revés.',
      calcular: (v) => u32(de(v, 1) + 1),
    },
    {
      formula: 'x & -x',
      contra: 0,
      usa: [0, 2],
      queHace: 'El único 1 que comparten es el más bajo.',
      calcular: (v) => u32(de(v, 0) & de(v, 2)),
    },
  ],
  potencia: [
    { ...RESTA_UNO, queHace: 'Se resta 1 para que una potencia de dos se quede como está.' },
    ...[1, 2, 4, 8, 16].map((sitios, lugar) => copiar(sitios, lugar + 1)),
    {
      formula: 'v + 1',
      contra: 6,
      usa: [6],
      queHace: 'Todo eran unos desde el más alto, así que al sumar 1 queda uno solo, un sitio más arriba.',
      calcular: (v) => u32(de(v, 6) + 1),
    },
  ],
  'byte-a-cero': [
    RESTA_UN_UNO_A_CADA_BYTE,
    {
      formula: '~x',
      contra: 0,
      usa: [0],
      queHace: 'Tiene un 1 arriba en los bytes que valían menos de `80`.',
      calcular: (v) => u32(~de(v, 0)),
    },
    {
      formula: '(x - unos) & ~x',
      contra: 1,
      usa: [1, 2],
      queHace: 'Se borra el bit de arriba de los bytes que ya lo tenían a 1.',
      calcular: (v) => u32(de(v, 1) & de(v, 2)),
    },
    {
      formula: '… & altos',
      contra: 3,
      usa: [3],
      queHace: 'De cada byte se queda solo el bit de arriba, que es la marca.',
      calcular: (v) => u32(de(v, 3) & ALTOS),
    },
  ],
  'sin-el-no': [
    RESTA_UN_UNO_A_CADA_BYTE,
    {
      formula: '… & altos',
      contra: 1,
      usa: [1],
      queHace: 'De cada byte se queda solo el bit de arriba, que es la marca.',
      calcular: (v) => u32(de(v, 1) & ALTOS),
    },
  ],
};

export const operacionesDe = (truco: Truco): readonly Operacion[] => OPERACIONES[truco];

/** `00000b40`: siempre ocho cifras. */
export const enHexadecimal = (valor: number): string => valor.toString(16).padStart(8, '0');

/** Los cuatro bytes, contando desde la derecha: el 0 es el de abajo. */
export const byteDe = (valor: number, cual: number): number => (valor >>> (8 * cual)) & 0xff;

const CUATRO = [0, 1, 2, 3] as const;
export const marcados = (marcas: number): readonly number[] =>
  CUATRO.filter((cual) => byteDe(marcas, cual) !== 0);
export const aCero = (palabra: number): readonly number[] =>
  CUATRO.filter((cual) => byteDe(palabra, cual) === 0);

export const contarUnos = (valor: number): number => valor.toString(2).replaceAll('0', '').length;

/** Lo que tiene que salir, contado sin ningún truco. */
export function deUnoEnUno(truco: Truco, palabra: number): number {
  const elMasBajo = Array.from({ length: 32 }, (_, bit) => 2 ** bit).find(
    (peso) => Math.floor(palabra / peso) % 2 === 1,
  );
  switch (truco) {
    case 'quitar':
      return palabra - (elMasBajo ?? 0);
    case 'aislar':
      return elMasBajo ?? 0;
    case 'potencia': {
      let potencia = 1;
      while (potencia < palabra) potencia *= 2;
      // El 0 y lo que pasa de 2³¹ dan la vuelta en una palabra de 32 bits.
      return palabra === 0 || potencia === 2 ** 32 ? 0 : potencia;
    }
    case 'byte-a-cero':
    case 'sin-el-no':
      return aCero(palabra).reduce((marcas, cual) => marcas + 0x80 * 256 ** cual, 0);
  }
}
