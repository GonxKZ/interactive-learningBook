/**
 * Dónde está cada figura con las tres maneras de guardarlas, y qué líneas de 64 bytes hay que traer para calcular su área.
 *
 * Los tamaños son los de `genericos-o-virtuales/medir` en x86-64. Un círculo tiene un `double`, y las otras dos figuras, dos.
 * Con `virtual` se les suma el puntero a la tabla, y `malloc` da a cualquiera de las tres un trozo de 32 bytes.
 */
import { barajar, crearAzar } from '../../azar/azar.ts';

export type Clase = 0 | 1 | 2;
export const CLASES = ['Circulo', 'Rectangulo', 'Triangulo'] as const;
export const DATOS: Readonly<Record<Clase, number>> = { 0: 8, 1: 16, 2: 16 };
const TODAS: readonly Clase[] = [0, 1, 2];

export type Manera = 'virtual' | 'variant' | 'plantilla';
export const MANERAS = ['virtual', 'variant', 'plantilla'] as const satisfies readonly Manera[];
/**
 * Cómo está la lista: como llegaron las figuras; ordenada por clase después de tenerlas todas, que con `virtual` mueve solo los
 * punteros; o pedidas desde el principio clase por clase.
 */
export type Orden = 'desordenadas' | 'ordenadas' | 'pedidas-en-orden';

export const LINEA = 64;
export const PUNTERO = 8;
export const TROZO = 32;
export const VARIANTE = 24;

/** Con esta cambia de clase dos veces de cada tres, como en una lista larga al azar. */
const SEMILLA = 8;
export const CUANTAS = 24;
export const LLEGAN: readonly Clase[] = barajar(
  crearAzar(SEMILLA),
  Array.from({ length: CUANTAS }, (_, i): Clase => TODAS[i % 3] ?? 0),
).valor;

/** Una cosa en la memoria. `figura` es su lugar entre las que llegaron. */
export interface Puesto {
  readonly que: 'puntero' | 'figura';
  readonly figura: number;
  readonly clase: Clase;
  readonly desde: number;
  readonly mide: number;
}

/** Un trozo seguido de memoria: la lista, los objetos sueltos o la lista de una clase. */
export interface Zona {
  readonly id: string;
  readonly puestos: readonly Puesto[];
  /** En qué línea empieza. Cada zona empieza en una nueva. */
  readonly linea: number;
  readonly lineas: number;
}

const porClase = (lista: readonly number[]): readonly number[] =>
  TODAS.flatMap((clase) => lista.filter((figura) => LLEGAN[figura] === clase));
const TAL_COMO_LLEGAN = LLEGAN.map((_, figura) => figura);

function zona(
  id: string,
  linea: number,
  que: Puesto['que'],
  lista: readonly number[],
  paso: number,
  mide = paso,
): Zona {
  const puestos = lista.map((figura, i): Puesto => ({
    que,
    figura,
    clase: LLEGAN[figura] ?? 0,
    desde: linea * LINEA + i * paso,
    mide,
  }));
  return { id, puestos, linea, lineas: Math.ceil((lista.length * paso) / LINEA) };
}

/** Las zonas de cada manera, una detrás de otra. */
export function zonasDe(manera: Manera, orden: Orden): readonly Zona[] {
  const lista = orden === 'desordenadas' ? TAL_COMO_LLEGAN : porClase(TAL_COMO_LLEGAN);
  if (manera === 'variant') return [zona('figuras', 0, 'figura', lista, VARIANTE)];
  if (manera === 'virtual') {
    const punteros = zona('lista', 0, 'puntero', lista, PUNTERO);
    const pedidas = orden === 'pedidas-en-orden' ? lista : TAL_COMO_LLEGAN;
    return [punteros, zona('objetos', punteros.lineas, 'figura', pedidas, TROZO)];
  }
  let linea = 0;
  return TODAS.map((clase) => {
    const suya = zona(
      `clase-${clase}`,
      linea,
      'figura',
      TAL_COMO_LLEGAN.filter((figura) => LLEGAN[figura] === clase),
      DATOS[clase],
    );
    linea += suya.lineas;
    return suya;
  });
}

/** Lo que se toca al llegar a cada figura, en el orden en que se recorre. */
export function recorrido(manera: Manera, orden: Orden): readonly (readonly Puesto[])[] {
  const zonas = zonasDe(manera, orden);
  if (manera !== 'virtual') return zonas.flatMap(({ puestos }) => puestos.map((puesto) => [puesto]));
  const [lista, objetos] = zonas;
  return (lista?.puestos ?? []).map((puntero) => {
    const objeto = objetos?.puestos.find(({ figura }) => figura === puntero.figura);
    return objeto === undefined ? [puntero] : [puntero, objeto];
  });
}

/** Las líneas en las que cae algo. Una figura de 24 bytes puede estar partida entre dos. */
export function lineasDe({ desde, mide }: Pick<Puesto, 'desde' | 'mide'>): readonly number[] {
  const [primera, ultima] = [Math.floor(desde / LINEA), Math.floor((desde + mide - 1) / LINEA)];
  return primera === ultima ? [primera] : [primera, ultima];
}
