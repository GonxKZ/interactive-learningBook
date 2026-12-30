/**
 * Una cuenta, las clases de nodo que hay en ella y las operaciones que se le hacen. Cada pareja de una clase y una operación
 * es un trozo de código, y las tres maneras de escribirlo se distinguen en quién lo guarda y en cómo se llega a él.
 *
 * Es el programa del capítulo, `ejemplos/patrones-de-recorrido-y-creacion/expresiones`.
 */

export const CLASES = ['numero', 'variable', 'binaria', 'negada'] as const;
/** `negada` es la que llega después, para el signo menos de delante. */
export type Clase = (typeof CLASES)[number];
export const OPERACIONES = ['evalua', 'escribe', 'cuenta'] as const;
/** `cuenta` es la que se pide después. */
export type Operacion = (typeof OPERACIONES)[number];
export const MANERAS = ['en-cada-clase', 'visitante', 'variante'] as const;
/** Una función virtual por operación, el patrón Visitor, y un `std::variant`. */
export type Manera = (typeof MANERAS)[number];

export interface Nodo {
  readonly clase: Clase;
  /** Lo que se escribe de él: el número, la variable o el signo. */
  readonly dice: string;
  /** Los sitios de sus dos lados, si es un signo. */
  readonly lados: readonly [number, number] | null;
}

/** `(1 + x) * (3 - 4)`, en el orden en que se llega a cada nodo: primero el signo, luego su izquierda y luego su derecha. */
export const CUENTA: readonly Nodo[] = [
  { clase: 'binaria', dice: '*', lados: [1, 4] },
  { clase: 'binaria', dice: '+', lados: [2, 3] },
  { clase: 'numero', dice: '1', lados: null },
  { clase: 'variable', dice: 'x', lados: null },
  { clase: 'binaria', dice: '-', lados: [5, 6] },
  { clase: 'numero', dice: '3', lados: null },
  { clase: 'numero', dice: '4', lados: null },
];
/** Lo que vale la variable. */
export const X = 2;

const nodoEn = (sitio: number): Nodo => {
  const nodo = CUENTA[sitio];
  if (nodo === undefined) throw new RangeError(`La cuenta no tiene ningún nodo ${sitio}`);
  return nodo;
};

/** El último nodo al que se llega por debajo de él. */
export function dondeAcaba(sitio: number): number {
  const { lados } = nodoEn(sitio);
  return lados === null ? sitio : dondeAcaba(lados[1]);
}

export function valeEl(sitio: number): number {
  const { clase, dice, lados } = nodoEn(sitio);
  if (lados === null) return clase === 'variable' ? X : Number(dice);
  const [a, b] = [valeEl(lados[0]), valeEl(lados[1])];
  return dice === '+' ? a + b : dice === '-' ? a - b : a * b;
}

/** Lo que lleva escrito `Escribe` cuando ha llegado a esos nodos. Con menos que todos, se queda a medias. */
export function escrito(llegados: number, sitio = 0): string {
  if (sitio >= llegados) return '';
  const { dice, lados } = nodoEn(sitio);
  if (lados === null) return dice;
  const [izquierda, derecha] = lados;
  const acabaLaIzquierda = dondeAcaba(izquierda) < llegados;
  const acabaLaDerecha = dondeAcaba(derecha) < llegados;
  return `(${escrito(llegados, izquierda)}${acabaLaIzquierda ? ` ${dice} ` : ''}${escrito(llegados, derecha)}${acabaLaDerecha ? ')' : ''}`;
}

/** Lo que hay que leer de la memoria para saber adónde saltar, en cada nodo. */
export const SALTOS: Readonly<Record<Manera, number>> = { 'en-cada-clase': 1, visitante: 2, variante: 0 };

/** Lo que se midió en el capítulo por cada nodo, al calcular. */
export const MEDIDAS: Readonly<Record<Manera, { readonly instrucciones: number; readonly saltos: number }>> =
  {
    'en-cada-clase': { instrucciones: 13.4, saltos: 1 },
    visitante: { instrucciones: 23.7, saltos: 2 },
    variante: { instrucciones: 22.6, saltos: 0 },
  };

/** Con funciones virtuales, el archivo es la clase del nodo. Con las otras dos, la operación. */
export const guardaLasClases = (manera: Manera): boolean => manera === 'en-cada-clase';

export interface Ampliada {
  readonly conNegada: boolean;
  readonly conCuenta: boolean;
}

/**
 * Cómo está un trozo de código. `nueva` va en un archivo que se acaba de escribir. `falta` hay que ponerla en uno que ya
 * estaba. `null` si no hace falta.
 */
export function casilla(
  manera: Manera,
  { conNegada, conCuenta }: Ampliada,
  clase: Clase,
  operacion: Operacion,
): 'escrita' | 'nueva' | 'falta' | null {
  const [claseNueva, operacionNueva] = [clase === 'negada', operacion === 'cuenta'];
  if ((claseNueva && !conNegada) || (operacionNueva && !conCuenta)) return null;
  if (!claseNueva && !operacionNueva) return 'escrita';
  const enArchivoNuevo = guardaLasClases(manera) ? claseNueva : operacionNueva;
  return enArchivoNuevo ? 'nueva' : 'falta';
}

export const clasesDe = ({ conNegada }: Ampliada): readonly Clase[] =>
  CLASES.filter((clase) => clase !== 'negada' || conNegada);
export const operacionesDe = ({ conCuenta }: Ampliada): readonly Operacion[] =>
  OPERACIONES.filter((operacion) => operacion !== 'cuenta' || conCuenta);

/** Los archivos que ya estaban y hay que abrir. */
export function hayQueAbrir(manera: Manera, ampliada: Ampliada): readonly (Clase | Operacion)[] {
  const [clases, operaciones] = [clasesDe(ampliada), operacionesDe(ampliada)];
  return guardaLasClases(manera)
    ? clases.filter((clase) =>
        operaciones.some((operacion) => casilla(manera, ampliada, clase, operacion) === 'falta'),
      )
    : operaciones.filter((operacion) =>
        clases.some((clase) => casilla(manera, ampliada, clase, operacion) === 'falta'),
      );
}
