/** Los programas del instrumento, escritos como los leería un núcleo x86-64. */
export type Operacion = 'carga' | 'multiplica' | 'suma' | 'pone' | 'guarda';

export interface Instruccion {
  /** Como se escribe en ensamblador, con la sintaxis de Intel. */
  readonly texto: string;
  readonly operacion: Operacion;
  readonly destino: string | null;
  readonly lee: readonly string[];
  /** El número que lleva dentro: el que pone, el que hay en la dirección que carga o el que suma. */
  readonly dato: number;
}

const carga = (destino: string, texto: string, lee: string, dato: number): Instruccion => ({
  texto,
  operacion: 'carga',
  destino,
  lee: [lee],
  dato,
});

const guarda = (texto: string, direccion: string, valor: string): Instruccion => ({
  texto,
  operacion: 'guarda',
  destino: null,
  lee: [direccion, valor],
  dato: 0,
});

const multiplica = (destino: string, por: string): Instruccion => ({
  texto: `imul ${destino}, ${por}`,
  operacion: 'multiplica',
  destino,
  lee: [destino, por],
  dato: 0,
});

const pone = (destino: string, dato: number): Instruccion => ({
  texto: `mov ${destino}, ${dato}`,
  operacion: 'pone',
  destino,
  lee: [],
  dato,
});

const repetir = (veces: number, trozo: readonly Instruccion[]): readonly Instruccion[] =>
  Array.from({ length: veces }).flatMap(() => trozo);

/** Lo que vale cada nombre antes de la primera instrucción, en el orden en que ocupan P1, P2, P3… */
export type Valores = readonly (readonly [nombre: string, valor: number])[];

/** `y[i] = x[i] * k` para tantos elementos seguidos. */
export function productos(cuantos: number): readonly Instruccion[] {
  return Array.from({ length: cuantos }, (_, i) => {
    const lejos = i === 0 ? '' : ` + ${8 * i}`;
    return [
      carga('rax', `mov rax, [rdi${lejos}]`, 'rdi', i + 2),
      multiplica('rax', 'rsi'),
      guarda(`mov [rdx${lejos}], rax`, 'rdx', 'rax'),
    ];
  }).flat();
}

export const VALORES_DE_LOS_PRODUCTOS: Valores = [
  ['rax', 0],
  ['rdx', 8192],
  ['rsi', 5],
  ['rdi', 4096],
];

/** Cada multiplicación usa el resultado de la anterior. */
export const encadenado = (veces: number): readonly Instruccion[] =>
  repetir(veces, [multiplica('rax', 'rsi')]);

/** Cada multiplicación empieza de un 3 recién puesto. */
export const desdeCero = (veces: number): readonly Instruccion[] =>
  repetir(veces, [pone('rax', 3), multiplica('rax', 'rsi')]);

export const VALORES_DE_LOS_BUCLES: Valores = [
  ['rax', 1],
  ['rsi', 2],
];
