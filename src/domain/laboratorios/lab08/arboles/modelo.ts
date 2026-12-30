/**
 * Un conjunto de claves de 64 bits guardado de tres maneras: en un árbol rojinegro, en un B-tree y en un
 * array ordenado. Cada una como memoria: qué hay en cada byte y quién lo ha puesto ahí.
 *
 * - El nodo rojinegro es el de `std::set` en libstdc++: color, padre, izquierda, derecha y la clave, 40 bytes.
 *   Se pide con `malloc`, uno por clave.
 * - El del B-tree lleva cuántas claves tiene y si es hoja, las claves y los hijos. Sale de una reserva de
 *   huecos iguales que empieza en una línea de caché; el que se devuelve es el primero que se vuelve a dar.
 * - El array ordenado se pide con `malloc` y dobla cuando se llena.
 *
 * La raíz, la cuenta, y por dónde van los asignadores son la cabecera: el programa los tiene en registros.
 */
import {
  MONTON_NUEVO,
  direccionEnElMonton,
  liberar,
  normalizarPrincipio,
  pedir,
  posicionEnElMonton,
} from '../comun/asignador.ts';
import type { Monton } from '../comun/asignador.ts';
import { leerMemoria } from '../comun/grabadora.ts';
import type { ConMemoria, Grabadora } from '../comun/grabadora.ts';
import { enteroEntre, potenciaDeDos } from '../comun/numeros.ts';

export type Estrategia = 'rojinegro' | 'b' | 'ordenado';

export interface Forma {
  readonly estrategia: Estrategia;
  /** Hijos que caben en un nodo del B-tree: 4, 8, 16 o 32. Claves, una menos. */
  readonly hijos: number;
  /** Cuántas veces se ha quitado una clave y se ha vuelto a poner antes de empezar. */
  readonly recambios: number;
  /** Decide qué claves se cambian. */
  readonly semilla: number;
  /** A cuántos bytes del principio de una línea empieza el montón: véase `normalizarPrincipio`. */
  readonly principio: number;
}

export interface Operacion {
  readonly tipo: 'buscar' | 'poner' | 'quitar' | 'recorrer';
  /** La clave, menos al recorrer. */
  readonly clave: number;
}

/** La reserva del B-tree: huecos seguidos y los que se han devuelto, el último delante. */
export interface Reserva {
  readonly siguiente: number;
  readonly libres: readonly number[];
}

export interface Cabecera {
  /** El nodo de arriba o, en el array, su primera casilla. `NADA` si no hay ninguno. */
  readonly raiz: number;
  readonly n: number;
  /** Claves que caben en el array ordenado. */
  readonly capacidad: number;
  readonly monton: Monton;
  readonly reserva: Reserva;
}

export interface EstadoDelArbol extends ConMemoria<Cabecera> {
  readonly forma: Forma;
}

export type GrabadoraDeArbol<Hecho> = Grabadora<Hecho, Cabecera>;
/** Lo que necesita quien lee y escribe dentro de un paso, sin cerrarlo. */
export type Libreta = Omit<GrabadoraDeArbol<never>, 'paso' | 'pasos'>;

/** Un puntero que no señala a ninguna parte. */
export const NADA = 0;
/** Principio de la reserva del B-tree. */
export const RESERVA = 0x10_0000;
export const LINEA = 64;
export const CLAVE = 8;
export const PUNTERO = 8;
export const CLAVE_MAXIMA = 2 ** 32 - 1;
export const CLAVES_COMO_MUCHO = 1000;
const RECAMBIOS_COMO_MUCHO = 2000;

export function normalizar({ estrategia, hijos, recambios, semilla, principio }: Forma): Forma {
  return {
    estrategia: estrategia === 'b' || estrategia === 'ordenado' ? estrategia : 'rojinegro',
    hijos: potenciaDeDos(hijos, 4, 32),
    recambios: enteroEntre(recambios, 0, RECAMBIOS_COMO_MUCHO),
    semilla: enteroEntre(semilla, 0, CLAVE_MAXIMA),
    principio: normalizarPrincipio(principio),
  };
}

// ---------------------------------------------------------------------------------------------------
// El nodo rojinegro

export const ROJO = 0;
export const NEGRO = 1;
export type Color = typeof ROJO | typeof NEGRO;
/** Dónde empieza cada campo. Detrás del color, que es un `enum` de 4 bytes, quedan 4 de relleno. */
export const CAMPO = { color: 0, padre: 8, izquierda: 16, derecha: 24, clave: 32 } as const;
export const NODO = 40;
export const BYTES_DEL_COLOR = 4;
export type Lado = 'izquierda' | 'derecha';
export const otroLado = (lado: Lado): Lado => (lado === 'izquierda' ? 'derecha' : 'izquierda');

// ---------------------------------------------------------------------------------------------------
// El nodo del B-tree

/** Las claves que caben en un nodo. */
export const clavesPorNodo = ({ hijos }: Forma): number => hijos - 1;
/** Las que tiene que tener un nodo que no sea la raíz. */
export const minimoPorNodo = ({ hijos }: Forma): number => hijos / 2 - 1;
/** Bytes de un nodo: cuenta y marca de hoja, las claves y los hijos. */
export const bytesPorNodo = ({ hijos }: Forma): number => 2 * CLAVE * hijos;
export const BYTES_DE_LA_CUENTA = 4;
export const MARCA_DE_HOJA = 4;
export const claveDelNodo = (nodo: number, orden: number): number => nodo + CLAVE + orden * CLAVE;
export const hijoDelNodo = ({ hijos }: Forma, nodo: number, orden: number): number =>
  nodo + hijos * CLAVE + orden * PUNTERO;

// ---------------------------------------------------------------------------------------------------
// Los asignadores

type ConCabecera = Pick<Libreta, 'cabecera' | 'ponerCabecera'>;

/** `malloc`: apunta el sitio en el montón y devuelve la dirección. */
export function reservar(g: ConCabecera, { principio }: Forma, bytes: number): number {
  const { monton, posicion } = pedir(g.cabecera().monton, bytes);
  g.ponerCabecera({ monton });
  return direccionEnElMonton(principio, posicion);
}

export function devolver(g: ConCabecera, { principio }: Forma, direccion: number): void {
  g.ponerCabecera({ monton: liberar(g.cabecera().monton, posicionEnElMonton(principio, direccion)) });
}

/** Un hueco de la reserva: el último que se devolvió o, si no hay ninguno, el siguiente sin estrenar. */
export function tomarHueco(g: ConCabecera, forma: Forma): number {
  const { siguiente, libres } = g.cabecera().reserva;
  const [devuelto, ...quedan] = libres;
  g.ponerCabecera({
    reserva: devuelto === undefined ? { siguiente: siguiente + 1, libres } : { siguiente, libres: quedan },
  });
  return devuelto ?? RESERVA + siguiente * bytesPorNodo(forma);
}

export function dejarHueco(g: ConCabecera, nodo: number): void {
  const { siguiente, libres } = g.cabecera().reserva;
  g.ponerCabecera({ reserva: { siguiente, libres: [nodo, ...libres] } });
}

export const iniciarArbol = (forma: Forma): EstadoDelArbol => ({
  forma,
  memoria: '',
  cabecera: {
    raiz: NADA,
    n: 0,
    capacidad: 0,
    monton: MONTON_NUEVO,
    reserva: { siguiente: 0, libres: [] },
  },
});

// ---------------------------------------------------------------------------------------------------
// Mirar sin que cuente

export function mirar(memoria: string, direccion: number): number {
  const valor = leerMemoria(memoria)[direccion];
  if (valor === undefined) throw new Error(`Nadie ha escrito en 0x${direccion.toString(16)}.`);
  return valor;
}

export interface NodoRojinegro {
  readonly nodo: number;
  readonly color: number;
  readonly padre: number;
  readonly izquierda: number;
  readonly derecha: number;
  readonly clave: number;
}

export const nodoRojinegro = (memoria: string, nodo: number): NodoRojinegro => ({
  nodo,
  color: mirar(memoria, nodo + CAMPO.color),
  padre: mirar(memoria, nodo + CAMPO.padre),
  izquierda: mirar(memoria, nodo + CAMPO.izquierda),
  derecha: mirar(memoria, nodo + CAMPO.derecha),
  clave: mirar(memoria, nodo + CAMPO.clave),
});

export interface NodoB {
  readonly nodo: number;
  readonly hoja: boolean;
  readonly claves: readonly number[];
  /** Vacía en una hoja. */
  readonly hijos: readonly number[];
}

export function nodoB(forma: Forma, memoria: string, nodo: number): NodoB {
  const n = mirar(memoria, nodo);
  const hoja = mirar(memoria, nodo + MARCA_DE_HOJA) === 1;
  return {
    nodo,
    hoja,
    claves: Array.from({ length: n }, (_, orden) => mirar(memoria, claveDelNodo(nodo, orden))),
    hijos: hoja
      ? []
      : Array.from({ length: n + 1 }, (_, orden) => mirar(memoria, hijoDelNodo(forma, nodo, orden))),
  };
}

/** Las claves guardadas, en el orden en que las da el recorrido. */
export function clavesDe({ forma, memoria, cabecera: { raiz, n } }: EstadoDelArbol): readonly number[] {
  if (raiz === NADA) return [];
  switch (forma.estrategia) {
    case 'ordenado':
      return Array.from({ length: n }, (_, orden) => mirar(memoria, raiz + orden * CLAVE));
    case 'rojinegro': {
      const bajo = (nodo: number): readonly number[] => {
        if (nodo === NADA) return [];
        const { izquierda, clave, derecha } = nodoRojinegro(memoria, nodo);
        return [...bajo(izquierda), clave, ...bajo(derecha)];
      };
      return bajo(raiz);
    }
    case 'b': {
      const bajo = (nodo: number): readonly number[] => {
        const { claves, hijos } = nodoB(forma, memoria, nodo);
        if (hijos.length === 0) return claves;
        return hijos.flatMap((hijo, orden) => [...bajo(hijo), ...claves.slice(orden, orden + 1)]);
      };
      return bajo(raiz);
    }
  }
}
