import type { Mesa } from './escena.ts';

/** Las dos mesas: con la pila y el montón uno al lado del otro, y uno encima del otro. */
export const MESAS = {
  ancha: { enFila: true, conBytes: false, alto: 116, letras: 26 },
  estrecha: { enFila: false, conBytes: false, alto: 150, letras: 26 },
} as const satisfies Readonly<Record<string, Mesa>>;
export type CualMesa = keyof typeof MESAS;
