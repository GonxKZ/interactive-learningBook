/** Las redes de tubos, tal como están en `ejemplos/caminos-y-flujos/agua`. */

export interface Tubo {
  readonly de: string;
  readonly a: string;
}

export interface Red {
  /** El primero es de donde sale el agua y el último, a donde tiene que llegar. */
  readonly nudos: readonly string[];
  readonly tubos: readonly Tubo[];
}

export const REDES = {
  agua: {
    nudos: ['Presa', 'Arco', 'Canal', 'Balsa', 'Dique', 'Villa'],
    tubos: [
      { de: 'Presa', a: 'Arco' },
      { de: 'Presa', a: 'Canal' },
      { de: 'Arco', a: 'Dique' },
      { de: 'Arco', a: 'Balsa' },
      { de: 'Canal', a: 'Dique' },
      { de: 'Balsa', a: 'Dique' },
      { de: 'Dique', a: 'Villa' },
      { de: 'Balsa', a: 'Villa' },
    ],
  },
  mala: {
    nudos: ['Fuente', 'Alto', 'Bajo', 'Destino'],
    tubos: [
      { de: 'Fuente', a: 'Alto' },
      { de: 'Fuente', a: 'Bajo' },
      { de: 'Alto', a: 'Bajo' },
      { de: 'Alto', a: 'Destino' },
      { de: 'Bajo', a: 'Destino' },
    ],
  },
} as const satisfies Readonly<Record<string, Red>>;

export type IdRed = keyof typeof REDES;

export const redDe = (id: IdRed): Red => REDES[id];
export const origenDe = ({ nudos }: Red): string => nudos[0] ?? '';
export const destinoDe = ({ nudos }: Red): string => nudos.at(-1) ?? '';

/** Los litros por segundo que caben en cada tubo de la presa. */
export const CABEN_EN_EL_AGUA: readonly number[] = [4, 3, 4, 3, 3, 2, 3, 4];
/** Y en la red de la mala suerte, cuatro tubos iguales y uno en medio. */
export const cabenEnLaMala = (fuera: number, medio: number): readonly number[] => [
  ...[fuera, fuera, medio],
  ...[fuera, fuera],
];
