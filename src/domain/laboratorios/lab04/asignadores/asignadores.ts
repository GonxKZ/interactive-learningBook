/** Los cinco asignadores, y el de glibc, detrás de una sola puerta: cada función elige el suyo por la clase del estado. */
import { arena, crearArena, rebobinar } from './arena.ts';
import type { EstadoDeArena } from './arena.ts';
import { buddy, crearBuddy } from './buddy.ts';
import type { EstadoDeBuddy } from './buddy.ts';
import { crearGlibc, glibc, recortar } from './glibc.ts';
import type { EstadoDeGlibc } from './glibc.ts';
import { crearLista, lista } from './lista.ts';
import type { EstadoDeLista, Politica } from './lista.ts';
import { crearPool, pool } from './pool.ts';
import type { EstadoDePool } from './pool.ts';
import { crearSlab, slab } from './slab.ts';
import type { EstadoDeSlab } from './slab.ts';
import type { IdDeBloque, Movimiento, Peticion, Trozo } from './terreno.ts';

export type EstadoDeAsignador =
  EstadoDeArena | EstadoDePool | EstadoDeSlab | EstadoDeBuddy | EstadoDeLista | EstadoDeGlibc;

export type EleccionDeAsignador =
  | { readonly clase: 'arena' }
  /** `casilla`: múltiplo de 16. */
  | { readonly clase: 'pool'; readonly casilla: number }
  | { readonly clase: 'slab'; readonly pagina: number }
  | { readonly clase: 'buddy'; readonly minimo: number }
  | { readonly clase: 'lista'; readonly politica: Politica; readonly fusion: boolean }
  /** El `malloc` de glibc 2.43. No tiene un terreno fijo: crece y encoge. */
  | { readonly clase: 'glibc' };

export function crear(eleccion: EleccionDeAsignador, terreno: number): EstadoDeAsignador {
  switch (eleccion.clase) {
    case 'arena':
      return crearArena(terreno);
    case 'pool':
      return crearPool(terreno, eleccion.casilla);
    case 'slab':
      return crearSlab(terreno, eleccion.pagina);
    case 'buddy':
      return crearBuddy(terreno, eleccion.minimo);
    case 'lista':
      return crearLista(terreno, eleccion.politica, eleccion.fusion);
    case 'glibc':
      return crearGlibc();
  }
}

type Pasos = readonly Movimiento<EstadoDeAsignador>[];

export function pedir(estado: EstadoDeAsignador, peticion: Peticion): Pasos {
  switch (estado.clase) {
    case 'arena':
      return arena.pedir(estado, peticion);
    case 'pool':
      return pool.pedir(estado, peticion);
    case 'slab':
      return slab.pedir(estado, peticion);
    case 'buddy':
      return buddy.pedir(estado, peticion);
    case 'lista':
      return lista.pedir(estado, peticion);
    case 'glibc':
      return glibc.pedir(estado, peticion);
  }
}

export function liberar(estado: EstadoDeAsignador, id: IdDeBloque): Pasos {
  switch (estado.clase) {
    case 'arena':
      return arena.liberar(estado, id);
    case 'pool':
      return pool.liberar(estado, id);
    case 'slab':
      return slab.liberar(estado, id);
    case 'buddy':
      return buddy.liberar(estado, id);
    case 'lista':
      return lista.liberar(estado, id);
    case 'glibc':
      return glibc.liberar(estado, id);
  }
}

export function trozosDe(estado: EstadoDeAsignador): readonly Trozo[] {
  switch (estado.clase) {
    case 'arena':
      return arena.trozos(estado);
    case 'pool':
      return pool.trozos(estado);
    case 'slab':
      return slab.trozos(estado);
    case 'buddy':
      return buddy.trozos(estado);
    case 'lista':
      return lista.trozos(estado);
    case 'glibc':
      return glibc.trozos(estado);
  }
}

export function mayorPeticion(estado: EstadoDeAsignador): number {
  switch (estado.clase) {
    case 'arena':
      return arena.mayorPeticion(estado);
    case 'pool':
      return pool.mayorPeticion(estado);
    case 'slab':
      return slab.mayorPeticion(estado);
    case 'buddy':
      return buddy.mayorPeticion(estado);
    case 'lista':
      return lista.mayorPeticion(estado);
    case 'glibc':
      return glibc.mayorPeticion();
  }
}

export function alineacionDe(estado: EstadoDeAsignador): number {
  switch (estado.clase) {
    case 'arena':
      return arena.alineacion(estado);
    case 'pool':
      return pool.alineacion(estado);
    case 'slab':
      return slab.alineacion(estado);
    case 'buddy':
      return buddy.alineacion(estado);
    case 'lista':
      return lista.alineacion(estado);
    case 'glibc':
      return glibc.alineacion();
  }
}

/** Los bloques que el asignador tiene entregados, por orden de dirección. */
export const entregados = (estado: EstadoDeAsignador): readonly IdDeBloque[] => [
  ...trozosDe(estado).flatMap((trozo) => (trozo.clase === 'bloque' ? [trozo.id] : [])),
  ...(estado.clase === 'glibc' ? estado.proyecciones.map(({ id }) => id) : []),
];

/** Libera todo lo entregado: la arena, de un golpe; los demás, bloque a bloque. */
export function liberarTodo(inicial: EstadoDeAsignador): Pasos {
  if (inicial.clase === 'arena') return rebobinar(inicial);
  let estado: EstadoDeAsignador = inicial;
  return entregados(inicial).flatMap((id) => {
    const pasos = liberar(estado, id);
    estado = pasos.at(-1)?.estado ?? estado;
    return pasos;
  });
}

/** Cambia el tamaño de un bloque sin perder lo que guarda. Solo sabe hacerlo glibc. */
export const cambiar = (estado: EstadoDeAsignador, peticion: Peticion): Pasos =>
  estado.clase === 'glibc'
    ? glibc.cambiar(estado, peticion)
    : [{ estado, hecho: { tipo: 'sin-realloc', id: peticion.id } }];

/** Le entrega al sistema todas las páginas enteras que no se usan. Con un terreno fijo no hay a quién. */
export const devolverPaginas = (estado: EstadoDeAsignador): Pasos =>
  estado.clase === 'glibc' ? recortar(estado) : [{ estado, hecho: { tipo: 'nada-que-devolver' } }];
