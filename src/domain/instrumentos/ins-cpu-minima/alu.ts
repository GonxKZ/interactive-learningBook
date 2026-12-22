/**
 * La ALU de la CPU mínima, calculada puerta a puerta. Cada cifra es un sumador completo de nueve NAND.
 *
 * La Y no necesita otro circuito: la primera NAND del sumador ya mira las dos cifras y contesta lo
 * contrario, así que basta con darle la vuelta con una décima NAND. Un multiplexor deja salir la suma, la
 * Y o la cifra del dato sin tocar.
 */
export type Bit = 0 | 1;
export type Operacion = 'suma' | 'y' | 'pasa';
export type Entrada = 'a' | 'b' | 'llega';
export type IdDeNand = 'n1' | 'n2' | 'n3' | 'n4' | 'n5' | 'n6' | 'n7' | 'suma' | 'acarreo' | 'y';
export type Cable = Entrada | IdDeNand;

export interface NandDeLaCifra {
  readonly id: IdDeNand;
  /** De dónde le llegan sus dos entradas. */
  readonly mira: readonly [Cable, Cable];
  /** Qué se puede leer en su salida. */
  readonly dice: string;
}

/** En orden: cada una mira solo entradas o puertas que ya han contestado. */
export const NAND_DE_UNA_CIFRA: readonly NandDeLaCifra[] = [
  { id: 'n1', mira: ['a', 'b'], dice: 'Vale 0 solo si las dos cifras son 1.' },
  { id: 'n2', mira: ['a', 'n1'], dice: 'Vale 0 solo si la cifra del acumulador es 1 y la del dato, 0.' },
  { id: 'n3', mira: ['b', 'n1'], dice: 'Vale 0 solo si la cifra del dato es 1 y la del acumulador, 0.' },
  { id: 'n4', mira: ['n2', 'n3'], dice: 'Vale 1 si las dos cifras son distintas. Es su O exclusiva.' },
  { id: 'n5', mira: ['n4', 'llega'], dice: 'Vale 0 si las cifras son distintas y llega un acarreo.' },
  { id: 'n6', mira: ['n4', 'n5'], dice: 'Vale 0 si las cifras son distintas y no llega acarreo.' },
  { id: 'n7', mira: ['llega', 'n5'], dice: 'Vale 0 si llega un acarreo y las cifras son iguales.' },
  { id: 'suma', mira: ['n6', 'n7'], dice: 'Es la cifra de la suma.' },
  { id: 'acarreo', mira: ['n5', 'n1'], dice: 'Vale 1 si hay que llevarse una a la cifra siguiente.' },
  { id: 'y', mira: ['n1', 'n1'], dice: 'Le da la vuelta a la primera, y con eso es la Y de las dos cifras.' },
];

export interface Cifra {
  readonly entran: Readonly<Record<Entrada, Bit>>;
  readonly puertas: Readonly<Record<IdDeNand, Bit>>;
  readonly acarreo: Bit;
  /** Lo que deja pasar el multiplexor. */
  readonly sale: Bit;
}

export interface Calculo {
  readonly resultado: number;
  /** De derecha a izquierda: la primera es la de las unidades. */
  readonly cifras: readonly Cifra[];
}

export const CIFRAS = 8;

const nand = (una: Bit, otra: Bit): Bit => (una === 1 && otra === 1 ? 0 : 1);
const cifraDe = (numero: number, lugar: number): Bit => (((numero >> lugar) & 1) === 1 ? 1 : 0);

function abrirCifra(a: Bit, b: Bit, llega: Bit, operacion: Operacion): Cifra {
  const n1 = nand(a, b);
  const n2 = nand(a, n1);
  const n3 = nand(b, n1);
  const n4 = nand(n2, n3);
  const n5 = nand(n4, llega);
  const n6 = nand(n4, n5);
  const n7 = nand(llega, n5);
  const suma = nand(n6, n7);
  const acarreo = nand(n5, n1);
  const y = nand(n1, n1);
  return {
    entran: { a, b, llega },
    puertas: { n1, n2, n3, n4, n5, n6, n7, suma, acarreo, y },
    acarreo,
    sale: { suma, y, pasa: b }[operacion],
  };
}

export function calcular(operacion: Operacion, a: number, b: number): Calculo {
  const cifras: Cifra[] = [];
  let resultado = 0;
  let llega: Bit = 0;
  for (let lugar = 0; lugar < CIFRAS; lugar += 1) {
    const cifra = abrirCifra(cifraDe(a, lugar), cifraDe(b, lugar), llega, operacion);
    cifras.push(cifra);
    resultado += cifra.sale * 2 ** lugar;
    llega = cifra.acarreo;
  }
  return { resultado, cifras };
}
