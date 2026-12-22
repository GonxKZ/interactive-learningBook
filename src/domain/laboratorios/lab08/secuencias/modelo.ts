/**
 * Una fila de números de 8 bytes guardada como `std::vector` o como `std::list`, con la memoria que usan las dos
 * en libstdc++.
 *
 * - El vector son tres punteros (dónde empieza, dónde acaba lo ocupado y dónde acaba el bloque) y un bloque con
 *   los números seguidos. Cuando no cabe uno más, pide un bloque mayor y se muda.
 * - La lista son dos punteros y una cuenta, y un nodo por número: el siguiente, el anterior y el número. Es un
 *   anillo: la propia lista hace de nodo entre el último y el primero.
 *
 * Los bloques y los nodos los da `malloc`. Las posiciones se cuentan desde el 0, como en C++.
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
import { mezclar } from '../comun/celdas.ts';
import { leerMemoria } from '../comun/grabadora.ts';
import type { ConMemoria, Grabadora } from '../comun/grabadora.ts';
import { enteroEntre, rango } from '../comun/numeros.ts';

export type Estrategia = 'vector' | 'lista';

export const CRECIMIENTOS = ['doble', 'medio', 'sumando'] as const;
/** Cuánto crece el vector al llenarse: el doble, la mitad más o siempre las mismas casillas. */
export type Crecimiento = (typeof CRECIMIENTOS)[number];

export interface Forma {
  readonly estrategia: Estrategia;
  readonly crecimiento: Crecimiento;
  /** Casillas que se piden antes de meter nada, como con `reserve`. Con 0, no se pide ninguna. */
  readonly reserva: number;
  /** Los nodos de la lista no están en la memoria en el orden en que se recorren, como después de `sort`. */
  readonly barajada: boolean;
  /** A cuántos bytes del principio de una línea empieza el montón: véase `normalizarPrincipio`. */
  readonly principio: number;
  readonly inicial: readonly number[];
}

export type Operacion =
  /** Añade números seguidos por el final: `valor`, `valor + 1`… */
  | { readonly tipo: 'anadir'; readonly valor: number; readonly cuantos: number }
  /** Mete un número delante del que está en una posición. */
  | { readonly tipo: 'meter'; readonly valor: number; readonly posicion: number }
  /** Mete un número delante del que señala el puntero guardado, que sigue señalando al mismo. */
  | { readonly tipo: 'meter-aqui'; readonly valor: number }
  | { readonly tipo: 'quitar'; readonly posicion: number }
  | { readonly tipo: 'recorrer' }
  /** Guarda la dirección del número que está en una posición. */
  | { readonly tipo: 'apuntar'; readonly posicion: number }
  /** Lee lo que hay en la dirección guardada. */
  | { readonly tipo: 'seguir' };

/**
 * Qué ha sido del puntero guardado. `corrido`: la dirección es del vector, pero el número que había allí se ha
 * ido a otra casilla. `perdido`: su memoria se ha devuelto.
 */
export type SuerteDelPuntero = 'vale' | 'corrido' | 'perdido';

export interface Puntero {
  readonly direccion: number;
  /** Lo que valía el número cuando se apuntó su dirección. */
  readonly valor: number;
  readonly suerte: SuerteDelPuntero;
}

/** Un bloque que ha tenido el vector y que nadie ha pisado después. */
export interface Bloque {
  readonly direccion: number;
  readonly capacidad: number;
  readonly suerte: 'recien-pedido' | 'en-uso' | 'devuelto';
}

/** Lo que el programa lleva en registros, y lo que sabe `malloc`. */
export interface Cabecera {
  readonly monton: Monton;
  /** Lo que lleva sumado el recorrido. `null` si la operación no suma nada. */
  readonly lleva: number | null;
  /** El nodo por el que va quien anda por la lista. `null` si no hay nadie. */
  readonly va: number | null;
  /** Un nodo recién pedido que todavía no está enganchado a la lista. */
  readonly suelto: number | null;
  readonly puntero: Puntero | null;
  /** De más viejo a más nuevo. La lista no usa ninguno. */
  readonly bloques: readonly Bloque[];
  /** Hasta dónde ha llegado alguna vez un bloque. Uno nuevo que empieza antes cae sobre memoria ya usada. */
  readonly techo: number;
}

export interface EstadoDeSecuencia extends ConMemoria<Cabecera> {
  readonly forma: Forma;
}

export type GrabadoraDeSecuencia<Hecho> = Grabadora<Hecho, Cabecera>;
/** Lo que necesita quien pide y devuelve memoria. */
export type ConCabecera = Pick<GrabadoraDeSecuencia<never>, 'cabecera' | 'ponerCabecera'>;

/** Dónde están los tres datos de la propia estructura. Es una variable del programa, en una línea para ella. */
export const OBJETO = 0x1000;
export const LINEA = 64;
export const DATO = 8;
/** Números que caben en una línea. */
export const POR_LINEA = LINEA / DATO;
/** El vector: dónde empieza el bloque, dónde acaba lo ocupado y dónde acaba el bloque. */
export const DEL_VECTOR = { inicio: OBJETO, fin: OBJETO + 8, tope: OBJETO + 16 } as const;
/** La lista: el primer nodo, el último y cuántos hay. Los dos primeros están donde los tendría un nodo. */
export const DE_LA_LISTA = { primero: OBJETO, ultimo: OBJETO + 8, cuantos: OBJETO + 16 } as const;
/** Dónde está cada cosa dentro de un nodo. */
export const DEL_NODO = { siguiente: 0, anterior: 8, valor: 16 } as const;
export const BYTES_DEL_NODO = 24;
/** Un puntero que no señala a ninguna parte. */
export const NADA = 0;

export const ELEMENTOS_COMO_MUCHO = 2048;
export const VALOR_COMO_MUCHO = 1_000_000;
/** Las casillas que se suman cada vez a un vector que no crece en proporción a lo que mide. */
export const DE_MAS = 16;

export function normalizar(forma: Forma): Forma {
  const { estrategia, crecimiento, reserva, barajada, principio, inicial } = forma;
  const esLista = estrategia === 'lista';
  return {
    estrategia: esLista ? 'lista' : 'vector',
    crecimiento: CRECIMIENTOS.includes(crecimiento) ? crecimiento : 'doble',
    reserva: esLista ? 0 : enteroEntre(reserva, 0, ELEMENTOS_COMO_MUCHO),
    barajada: esLista && barajada,
    principio: normalizarPrincipio(principio),
    inicial: inicial
      .slice(0, ELEMENTOS_COMO_MUCHO)
      .map((valor) => enteroEntre(valor, -VALOR_COMO_MUCHO, VALOR_COMO_MUCHO)),
  };
}

/** Hasta estos números, cada paso de un recorrido es lo más pequeño que se puede contar: una línea o un nodo. */
const DE_UNO_EN_UNO = 32;

/**
 * Los números que avanza un paso de un recorrido. Con muchos, los mismos en el vector y en la lista, para que los
 * dos lleguen a la vez y se vea lo que toca cada uno. Mil salen en dieciséis pasos.
 */
export const tandaDe = (n: number): number =>
  n <= DE_UNO_EN_UNO ? 1 : POR_LINEA * Math.ceil(Math.min(n, 1024) / 128);

/** Las casillas del bloque siguiente, cuando el de `capacidad` está lleno. */
export function capacidadSiguiente(crecimiento: Crecimiento, capacidad: number): number {
  switch (crecimiento) {
    case 'doble':
      return Math.max(1, 2 * capacidad);
    case 'medio':
      return Math.max(capacidad + 1, capacidad + Math.floor(capacidad / 2));
    case 'sumando':
      return capacidad + DE_MAS;
  }
}

/** En qué orden se crearon los nodos de una lista: qué posición ocupa el primero que se pidió, el segundo… */
export function ordenDeCreacion({ barajada, inicial }: Forma): readonly number[] {
  const posiciones = rango(0, inicial.length);
  return barajada ? posiciones.toSorted((una, otra) => mezclar(una) - mezclar(otra)) : posiciones;
}

export const nuevaSecuencia = (forma: Forma): EstadoDeSecuencia => ({
  forma,
  memoria: '',
  cabecera: {
    monton: MONTON_NUEVO,
    lleva: null,
    va: null,
    suelto: null,
    puntero: null,
    bloques: [],
    techo: 0,
  },
});

// ---------------------------------------------------------------------------------------------------
// `malloc` y `free`

export function reservar(g: ConCabecera, { principio }: Forma, bytes: number): number {
  const { monton, posicion } = pedir(g.cabecera().monton, bytes);
  g.ponerCabecera({ monton });
  return direccionEnElMonton(principio, posicion);
}

export function devolver(g: ConCabecera, { principio }: Forma, direccion: number): void {
  g.ponerCabecera({ monton: liberar(g.cabecera().monton, posicionEnElMonton(principio, direccion)) });
}

// ---------------------------------------------------------------------------------------------------
// Mirar sin que cuente

export function mirar(memoria: string, direccion: number): number {
  const valor = leerMemoria(memoria)[direccion];
  if (valor === undefined) throw new Error(`Nadie ha escrito en 0x${direccion.toString(16)}.`);
  return valor;
}

/** Lo que hay en una dirección, o `null` si nadie ha escrito en ella. */
export const loQueHaya = (memoria: string, direccion: number): number | null =>
  leerMemoria(memoria)[direccion] ?? null;

export interface VectorPorDentro {
  /** Dónde empieza el bloque. `NADA` si no tiene ninguno. */
  readonly inicio: number;
  readonly n: number;
  readonly capacidad: number;
}

export function vectorPorDentro({ memoria }: EstadoDeSecuencia): VectorPorDentro {
  const inicio = mirar(memoria, DEL_VECTOR.inicio);
  return {
    inicio,
    n: (mirar(memoria, DEL_VECTOR.fin) - inicio) / DATO,
    capacidad: (mirar(memoria, DEL_VECTOR.tope) - inicio) / DATO,
  };
}

const NODOS = new WeakMap<EstadoDeSecuencia, readonly number[]>();

/**
 * Los nodos de una lista, en el orden en que se recorren. Se calculan una vez por estado: para mil nodos hay que
 * seguir mil punteros, y quien dibuja pregunta por ellos muchas veces.
 */
export function nodosDe(estado: EstadoDeSecuencia): readonly number[] {
  const guardados = NODOS.get(estado);
  if (guardados !== undefined) return guardados;
  const { memoria } = estado;
  const nodos: number[] = [];
  for (
    let nodo = mirar(memoria, DE_LA_LISTA.primero);
    nodo !== OBJETO && nodos.length <= ELEMENTOS_COMO_MUCHO + 1;
    nodo = mirar(memoria, nodo + DEL_NODO.siguiente)
  )
    nodos.push(nodo);
  NODOS.set(estado, nodos);
  return nodos;
}

export const cuantosHay = (estado: EstadoDeSecuencia): number =>
  estado.forma.estrategia === 'vector'
    ? vectorPorDentro(estado).n
    : mirar(estado.memoria, DE_LA_LISTA.cuantos);

/** Las direcciones de los números, en orden. */
export function direccionesDe(estado: EstadoDeSecuencia): readonly number[] {
  if (estado.forma.estrategia === 'lista') return nodosDe(estado).map((nodo) => nodo + DEL_NODO.valor);
  const { inicio, n } = vectorPorDentro(estado);
  return rango(0, n).map((casilla) => inicio + casilla * DATO);
}

export const elementosDe = (estado: EstadoDeSecuencia): readonly number[] =>
  direccionesDe(estado).map((direccion) => mirar(estado.memoria, direccion));
