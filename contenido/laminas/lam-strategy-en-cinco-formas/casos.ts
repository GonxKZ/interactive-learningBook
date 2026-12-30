/**
 * Qué mezcla hay puesta en cada forma en cada caso, y por dónde va la llamada. Lo que cuesta cada color lo cuenta el
 * programa del capítulo, y lo que hace cada una cuando no hay ninguna mezcla está probado con el mismo compilador.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { pasosDe } from '#dominio/montaje/formas.ts';

/** De la que queda más lejos a la que queda más cerca. */
export const FORMAS = ['function', 'virtual', 'puntero', 'enum', 'plantilla'] as const;
export type Forma = (typeof FORMAS)[number];

/** Las instrucciones que cuesta cada color, contadas en una fila de un millón. */
const POR_COLOR: Readonly<Record<Forma, number>> = {
  function: 23,
  virtual: 19,
  puntero: 17,
  enum: 1.3,
  plantilla: 1.3,
};
/** Las de la forma virtual cuando se le pide la fila entera. */
const POR_FILAS = 1.4;

export type Mezcla = 'opacidad' | 'multiplicar' | 'sumar' | 'curva' | 'ninguna';

/** El color de los casos: un fondo de 200, una tinta de 100, y la opacidad a 128 de 255. */
export const FONDO = 200;
export const TINTA = 100;
export const OPACIDAD = 128;

/** La cuenta de cada mezcla, con la opacidad ya puesta. En el programa es `fondo * (255 - cuanta) + tinta * cuanta`. */
export const CUENTA: Readonly<Record<Mezcla, readonly string[]>> = {
  opacidad: [`f*${String(255 - OPACIDAD)}`, `+t*${String(OPACIDAD)}`],
  multiplicar: ['f*t'],
  sumar: ['f+t'],
  curva: ['curva', '[t]'],
  ninguna: [],
};

/** Lo que sale al mezclarlos. La división entre 255 tira los decimales, como la de C++. */
export const resultado = (mezcla: Exclude<Mezcla, 'ninguna'>): number => {
  switch (mezcla) {
    case 'opacidad':
      return Math.floor((FONDO * (255 - OPACIDAD) + TINTA * OPACIDAD) / 255);
    case 'multiplicar':
      return Math.floor((FONDO * TINTA) / 255);
    case 'sumar':
      return Math.min(FONDO + TINTA, 255);
    case 'curva':
      return Math.floor((TINTA * TINTA) / 255);
  }
};

export interface Estado {
  readonly luces: readonly string[];
  readonly puesta: Readonly<Record<Forma, Mezcla>>;
  /** La forma en la que se sigue una llamada, y por dónde va: del 1 al 4, que es la mezcla hecha. */
  readonly sigue?: 'virtual' | 'function';
  readonly llega: 1 | 2 | 3 | 4;
  /** En el papel están las dos cosas que puede guardar un `std::function`. En un caso, la que toca. */
  readonly lasDos: boolean;
  /** La copia de la curva que se hace al copiar el `std::function`. */
  readonly copiada: boolean;
  /** A la mezcla virtual se le pide la fila entera. */
  readonly porFilas: boolean;
  /** Lo que hay donde estaba la mezcla virtual, si la han destruido y la capa la sigue señalando. */
  readonly enSuSitio?: 'otra cosa' | 'otra mezcla';
  /** Las instrucciones que lleva cada forma, cuando se las compara. */
  readonly van?: number;
  /** El camino que se levanta para mirarlo. */
  readonly alza?: Forma;
}

export const REPOSO: Estado = {
  luces: [],
  puesta: {
    function: 'opacidad',
    virtual: 'opacidad',
    puntero: 'multiplicar',
    enum: 'multiplicar',
    plantilla: 'opacidad',
  },
  llega: 4,
  lasDos: true,
  copiada: false,
  porFilas: false,
};

/** Se va cambiando una forma cada vez, y las anteriores se quedan cambiadas. */
const deUnaEnUna = (
  cambios: readonly (readonly [Forma, Mezcla])[],
  mas: Partial<Estado> = {},
): readonly Estado[] =>
  cambios.map(([forma], hasta): Estado => ({
    ...REPOSO,
    lasDos: false,
    ...mas,
    puesta: { ...REPOSO.puesta, ...Object.fromEntries(cambios.slice(0, hasta + 1)) },
    luces: [forma],
  }));

const CURVA: Estado = {
  ...REPOSO,
  lasDos: false,
  sigue: 'function',
  puesta: { ...REPOSO.puesta, function: 'curva' },
};

/** El objeto virtual se ha destruido, y en su sitio `malloc` ha apuntado cosas suyas. */
const DESTRUIDA: Estado = { ...REPOSO, sigue: 'virtual', llega: 1, enSuSitio: 'otra cosa' };

export const estadoDelPaso = pasosDe<Estado>({
  'dos-lecturas': [
    { ...REPOSO, sigue: 'virtual', llega: 1, luces: ['virtual-puntero'] },
    { ...REPOSO, sigue: 'virtual', llega: 2, luces: ['virtual-de-quien'] },
    { ...REPOSO, sigue: 'virtual', llega: 3, luces: ['virtual-con'] },
    { ...REPOSO, sigue: 'virtual', llega: 4, luces: ['codigo-virtual', 'virtual-dato'] },
  ],
  'por-dentro-de-function': [
    { ...REPOSO, lasDos: false, sigue: 'function', llega: 1, luces: ['function-gestor'] },
    { ...REPOSO, lasDos: false, sigue: 'function', llega: 2, luces: ['function-invocador'] },
    { ...REPOSO, lasDos: false, sigue: 'function', llega: 3, luces: ['function-dato'] },
    { ...REPOSO, lasDos: false, sigue: 'function', llega: 4, luces: ['codigo-function'] },
  ],
  'no-cabe': [
    { ...CURVA, llega: 1, luces: ['function-piso', 'function-dato'] },
    { ...CURVA, llega: 3, luces: ['function-dato'] },
    { ...CURVA, llega: 4, luces: ['codigo-function', 'function-piso'] },
    { ...CURVA, llega: 4, copiada: true, luces: ['function-gestor', 'function-copia'] },
  ],
  'poner-otra': deUnaEnUna([
    ['virtual', 'multiplicar'],
    ['puntero', 'sumar'],
    ['function', 'multiplicar'],
    ['enum', 'sumar'],
    ['plantilla', 'multiplicar'],
  ]),
  'sin-mezcla': deUnaEnUna(FORMAS.map((forma) => [forma, 'ninguna'] as const)),
  'se-destruye': [
    { ...DESTRUIDA, luces: ['virtual-de-quien', 'virtual-dato'] },
    { ...DESTRUIDA, llega: 2, luces: ['virtual-de-quien'] },
    {
      ...REPOSO,
      sigue: 'virtual',
      enSuSitio: 'otra mezcla',
      puesta: { ...REPOSO.puesta, virtual: 'sumar' },
      luces: ['codigo-virtual', 'virtual-de-quien'],
    },
  ],
  'la-misma-fila': [21, 152, 304, 368].map((van): Estado => ({ ...REPOSO, van })),
  'por-filas': [
    { ...REPOSO, porFilas: true, sigue: 'virtual', llega: 3, luces: ['virtual'] },
    { ...REPOSO, porFilas: true, sigue: 'virtual', llega: 4, luces: ['codigo-virtual'] },
  ],
  'cada-vez-mas-cerca': FORMAS.map((forma): Estado => ({ ...REPOSO, luces: [forma], alza: forma })),
}) satisfies EstadoDelPaso<Estado>;

/** Las instrucciones que cuesta un color en esa forma. Es lo que mide su camino. */
export const listonesDe = ({ porFilas }: Estado, forma: Forma): number =>
  porFilas && forma === 'virtual' ? POR_FILAS : POR_COLOR[forma];

/** Los colores que se ven de la fila en cada camino. */
export const COLORES = 16;
/** El color por el que va el bucle en el papel, en las que mezclan de uno en uno. */
const EN_CURSO = 7;

/** Si el bucle mezcla de uno en uno. Las otras, de dieciséis en dieciséis. */
export const deUnoEnUno = (estado: Estado, forma: Forma): boolean => listonesDe(estado, forma) > 2;

/** Los que ya están mezclados en ese camino, y los que se están mezclando. */
export function porDondeVa(
  estado: Estado,
  forma: Forma,
): { readonly hechos: number; readonly ahora: number } {
  const { puesta, van, sigue, llega } = estado;
  if (puesta[forma] === 'ninguna') return { hechos: 0, ahora: 0 };
  const deUna = deUnoEnUno(estado, forma) ? 1 : COLORES;
  if (van !== undefined) {
    const tandas = Math.floor(van / (listonesDe(estado, forma) * deUna) + 1e-9);
    const hechos = Math.min(COLORES, tandas * deUna);
    return { hechos, ahora: hechos < COLORES ? deUna : 0 };
  }
  // Mientras se busca adónde saltar, todavía no se ha mezclado el anterior.
  if (deUna === COLORES) return { hechos: 0, ahora: sigue === forma && llega < 4 ? 0 : COLORES };
  return { hechos: EN_CURSO - (sigue === forma && llega < 4 ? 1 : 0), ahora: 1 };
}
