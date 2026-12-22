/**
 * Con cuánta fuerza atrae cada operador a sus operandos. Es la tabla de precedencia de L escrita como
 * números, que es lo que necesita el analizador de Pratt.
 */
import type { OperadorBinario, OperadorUnario } from './ast.ts';
import type { ClaseDeFicha, Ficha } from './fichas.ts';

export type Asociatividad = 'izquierda' | 'derecha' | 'ninguna';

export interface Infijo {
  readonly fuerza: number;
  readonly asociatividad: Asociatividad;
}

export interface TablaDeFuerzas {
  readonly infijos: Readonly<Record<OperadorBinario, Infijo>>;
  readonly prefijos: Readonly<Record<OperadorUnario, number>>;
}

const nivel = (fuerza: number, asociatividad: Asociatividad): Infijo => ({ fuerza, asociatividad });

export const FUERZAS_DE_L: TablaDeFuerzas = {
  infijos: {
    o: nivel(10, 'izquierda'),
    y: nivel(20, 'izquierda'),
    '==': nivel(40, 'ninguna'),
    '!=': nivel(40, 'ninguna'),
    '<': nivel(50, 'ninguna'),
    '<=': nivel(50, 'ninguna'),
    '>': nivel(50, 'ninguna'),
    '>=': nivel(50, 'ninguna'),
    '+': nivel(60, 'izquierda'),
    '-': nivel(60, 'izquierda'),
    '++': nivel(60, 'izquierda'),
    '*': nivel(70, 'izquierda'),
    '/': nivel(70, 'izquierda'),
    '%': nivel(70, 'izquierda'),
  },
  prefijos: { no: 30, '-': 80 },
};

const INFIJOS: ReadonlyMap<ClaseDeFicha, OperadorBinario> = new Map<ClaseDeFicha, OperadorBinario>(
  (['==', '!=', '<', '<=', '>', '>=', '+', '-', '++', '*', '/', '%'] as const).map((simbolo) => [
    simbolo,
    simbolo,
  ]),
);

/** El operador que hace una ficha si está detrás de una expresión completa; `null` si no es ninguno. */
export function comoInfijo({ clase, lexema }: Ficha): OperadorBinario | null {
  if (clase === 'nombre') return lexema === 'y' || lexema === 'o' ? lexema : null;
  return INFIJOS.get(clase) ?? null;
}

/** La fuerza mínima que tiene que tener lo que venga a la derecha de un operador para meterse en su operando. */
export const minimoADerecha = ({ fuerza, asociatividad }: Infijo): number =>
  asociatividad === 'derecha' ? fuerza : fuerza + 1;
