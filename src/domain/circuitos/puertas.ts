/**
 * Circuitos grandes, puerta a puerta. Un sumador de 64 bits tiene 2304 transistores y para seguir el
 * acarreo no hace falta mirarlos todos: basta saber qué hace cada NAND y que tarda un paso. Las pruebas
 * comprueban que este tiempo coincide con el que sale de simular los transistores uno a uno.
 */
import type { Bit } from './conduccion.ts';
import { aplanar, type Cajon, type Nodo, type Tablero } from './red.ts';

export const PUERTAS = ['nand', 'no', 'nor'] as const;
export type ClaseDePuerta = (typeof PUERTAS)[number];

export interface Puerta {
  readonly ruta: string;
  readonly clase: ClaseDePuerta;
  readonly entradas: readonly Nodo[];
  readonly salida: Nodo;
}

export interface RedDePuertas {
  readonly puertas: readonly Puerta[];
  readonly nodos: readonly Nodo[];
  readonly entradas: readonly string[];
  readonly salidas: readonly string[];
  readonly nodoDe: Readonly<Record<string, Nodo>>;
}

export type Bits = Readonly<Record<Nodo, Bit | null>>;

const CERRADAS: ReadonlySet<string> = new Set(PUERTAS);
const esPuerta = (clase: string): clase is ClaseDePuerta => CERRADAS.has(clase);

/** Abre un tablero hasta las puertas de una sola etapa (NAND, NO y NOR) y las deja cerradas. */
export function abrirHastaPuertas(tablero: Tablero, cajon: Cajon): RedDePuertas {
  const red = aplanar(tablero, cajon, CERRADAS);
  const [suelto] = red.interruptores;
  if (suelto !== undefined) throw new RangeError(`«${suelto.id}» es un interruptor suelto, no una puerta`);
  return {
    puertas: red.cajas.flatMap(({ ruta, caja, puertos }) => {
      if (!esPuerta(caja)) return [];
      const { s: salida = '', ...entradas } = puertos;
      return [{ ruta, clase: caja, entradas: Object.values(entradas), salida }];
    }),
    nodos: red.nodos,
    entradas: red.entradas,
    salidas: red.salidas,
    nodoDe: red.nodoDe,
  };
}

/** Lo que contesta una puerta. Con una entrada desconocida solo contesta si la otra ya decide. */
export function contestar(clase: ClaseDePuerta, entradas: readonly (Bit | null)[]): Bit | null {
  const manda = clase === 'nor' ? 1 : 0;
  if (entradas.includes(manda)) return manda === 1 ? 0 : 1;
  return entradas.includes(null) ? null : manda;
}

/** Todo desconocido salvo la alimentación y tierra. */
export function sinEncender(red: RedDePuertas): Bits {
  return Object.fromEntries(red.nodos.map((nodo) => [nodo, null]));
}

export const ponerEntradas = (bits: Bits, entradas: Readonly<Record<string, Bit>>): Bits => ({
  ...bits,
  vdd: 1,
  gnd: 0,
  ...entradas,
});

/** Un paso: todas las puertas miran a la vez lo que había y contestan. */
export function pasoDePuertas(red: RedDePuertas, bits: Bits): Bits {
  const nuevos: Record<Nodo, Bit | null> = { ...bits };
  for (const { clase, entradas, salida } of red.puertas) {
    nuevos[salida] = contestar(
      clase,
      entradas.map((nodo) => bits[nodo] ?? null),
    );
  }
  return nuevos;
}

/** Las puertas de un circuito combinacional, cada una detrás de las que la alimentan. */
export interface OrdenDePuertas {
  readonly red: RedDePuertas;
  readonly puertas: readonly Puerta[];
  /** Cuántas puertas seguidas hay, como mucho, entre las entradas y cada nodo. */
  readonly nivel: Readonly<Record<Nodo, number>>;
}

/** Las ordena, o `null` si alguna depende de su propia salida: entonces el circuito recuerda. */
export function ordenar(red: RedDePuertas): OrdenDePuertas | null {
  const autoras = new Map(red.puertas.map((puerta) => [puerta.salida, puerta]));
  const nivel: Record<Nodo, number> = Object.fromEntries(
    red.nodos.filter((nodo) => !autoras.has(nodo)).map((nodo) => [nodo, 0]),
  );
  const puertas: Puerta[] = [];
  let quedan = red.puertas;
  while (quedan.length > 0) {
    const listas = quedan.filter(({ entradas }) => entradas.every((nodo) => nivel[nodo] !== undefined));
    if (listas.length === 0) return null;
    for (const { entradas, salida } of listas)
      nivel[salida] = 1 + Math.max(...entradas.map((nodo) => nivel[nodo] ?? 0));
    puertas.push(...listas);
    const colocadas = new Set(listas);
    quedan = quedan.filter((puerta) => !colocadas.has(puerta));
  }
  return { red, puertas, nivel };
}

/**
 * Prepara un circuito para calcularlo muchas veces: con unas entradas, lo que acaba habiendo en cada nodo,
 * sin contar el tiempo. Los nodos se numeran y el nombre de cada uno se busca una sola vez.
 */
export function evaluadorDe({
  red,
  puertas,
}: OrdenDePuertas): (entradas: Readonly<Record<string, Bit>>) => Bits {
  const numero = new Map(red.nodos.map((nodo, i) => [nodo, i]));
  const numeroDe = (nodo: Nodo): number => numero.get(nodo) ?? -1;
  const numeradas = puertas.map(({ clase, entradas, salida }) => ({
    clase,
    entradas: entradas.map(numeroDe),
    salida: numeroDe(salida),
  }));
  return (entradas) => {
    const bits: (Bit | null)[] = red.nodos.map(() => null);
    for (const [nodo, bit] of Object.entries(ponerEntradas({}, entradas))) bits[numeroDe(nodo)] = bit;
    for (const { clase, entradas: nodos, salida } of numeradas)
      bits[salida] = contestar(
        clase,
        nodos.map((nodo) => bits[nodo] ?? null),
      );
    return Object.fromEntries(red.nodos.map((nodo, i) => [nodo, bits[i] ?? null]));
  };
}

export const evaluar = (orden: OrdenDePuertas, entradas: Readonly<Record<string, Bit>>): Bits =>
  evaluadorDe(orden)(entradas);

/** La cadena de puertas más larga del circuito, de la entrada a la salida: su camino crítico. */
export function caminoMasLargo({ puertas, nivel }: OrdenDePuertas): readonly Puerta[] {
  const autoras = new Map(puertas.map((puerta) => [puerta.salida, puerta]));
  const masTardia = (nodos: readonly Nodo[]): Nodo | undefined =>
    nodos.reduce<Nodo | undefined>(
      (peor, nodo) => (peor === undefined || (nivel[nodo] ?? 0) > (nivel[peor] ?? 0) ? nodo : peor),
      undefined,
    );
  const camino: Puerta[] = [];
  let puerta = autoras.get(masTardia(puertas.map(({ salida }) => salida)) ?? '');
  while (puerta !== undefined) {
    camino.unshift(puerta);
    puerta = autoras.get(masTardia(puerta.entradas) ?? '');
  }
  return camino;
}
