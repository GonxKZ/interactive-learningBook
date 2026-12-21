/**
 * El conjunto como memoria: qué zonas ocupa cada estructura, dónde empieza cada una y qué hay en cada
 * casilla antes de que nadie la escriba.
 *
 * La disposición es la de un `struct` de C++ alineado a 64 bytes, el mismo que usa el contraste con
 * Valgrind: `n` en el byte 0 y cada zona en la línea siguiente a la anterior.
 */
import { leerCasilla } from '../comun/celdas.ts';
import type { ContenidoInicial, Escritas } from '../comun/celdas.ts';
import type { Acceso, TipoDeAcceso } from '../comun/memoria.ts';

export type Estructura = 'disperso' | 'bits' | 'hash';

/** Un handle: la ranura de un objeto y la generación que tenía la ranura cuando se creó. */
export interface Handle {
  readonly ranura: number;
  readonly generacion: number;
}

export type Operacion =
  | { readonly tipo: 'meter' | 'quitar' | 'contiene'; readonly valor: number }
  | { readonly tipo: 'vaciar' | 'recorrer' }
  | { readonly tipo: 'crear'; readonly ranura: number }
  | { readonly tipo: 'destruir' | 'usar'; readonly handle: Handle };

export interface Configuracion {
  readonly estructura: Estructura;
  /** Valores posibles, del 0 al universo menos uno. Potencia de dos entre 16 y 65 536. */
  readonly universo: number;
  /** Si `denso` y `disperso` empiezan con lo que dejó en esa memoria un uso anterior. */
  readonly sinLimpiar: boolean;
  /** Qué basura hay, si la hay. */
  readonly semilla: number;
  /** Si el conjunto guarda las ranuras vivas de un almacén de objetos a los que se llega por handle. */
  readonly handles: boolean;
  /** Bits de generación de cada handle, de 0 a 8. */
  readonly generacion: number;
  /** Casillas de la tabla hash. Potencia de dos entre 16 y 65 536. */
  readonly casillas: number;
  /** Las operaciones que hará la escena, en orden. */
  readonly programa: readonly Operacion[];
}

export type Region = 'n' | 'denso' | 'disperso' | 'generaciones' | 'palabras' | 'casillas';
export type RegionConCasillas = Exclude<Region, 'n'>;

/** Lo escrito en cada zona y el valor de `n`, que siempre empieza a cero. */
export interface Memoria extends Readonly<Record<RegionConCasillas, Escritas>> {
  readonly n: number;
}

export interface EstadoDelConjunto {
  readonly configuracion: Configuracion;
  readonly memoria: Memoria;
  /** Los handles que se han destruido, en orden. */
  readonly destruidos: readonly Handle[];
}

export interface Zona {
  readonly desplazamiento: number;
  readonly bytes: number;
  readonly casillas: number;
}

export type Disposicion = Readonly<Record<Region, Zona>>;

/** Dirección del primer byte de la estructura. Es múltiplo de 64, como en el programa de C++. */
export const BASE = 0x1000;
export const BYTES_POR_LINEA = 64;
/** Lo que guarda una casilla vacía de la tabla hash. */
export const VACIA = 0xff_ff_ff_ff;

function potenciaDeDos(valor: number, minimo: number, maximo: number): number {
  const acotado = Math.min(maximo, Math.max(minimo, Number.isFinite(valor) ? valor : minimo));
  return 2 ** Math.floor(Math.log2(acotado));
}

function enteroEntre(valor: number, minimo: number, maximo: number): number {
  return Math.min(maximo, Math.max(minimo, Number.isFinite(valor) ? Math.trunc(valor) : minimo));
}

/** La configuración con cada campo dentro de lo que la mesa sabe simular. */
export function normalizar(configuracion: Configuracion): Configuracion {
  const { estructura } = configuracion;
  const disperso = estructura === 'disperso';
  const handles = disperso && configuracion.handles;
  return {
    estructura: estructura === 'bits' || estructura === 'hash' ? estructura : 'disperso',
    universo: potenciaDeDos(configuracion.universo, 16, 65_536),
    sinLimpiar: disperso && configuracion.sinLimpiar,
    semilla: Number.isFinite(configuracion.semilla) ? Math.trunc(configuracion.semilla) >>> 0 : 0,
    handles,
    generacion: handles ? enteroEntre(configuracion.generacion, 0, 8) : 0,
    casillas: estructura === 'hash' ? potenciaDeDos(configuracion.casillas, 16, 65_536) : 16,
    programa: configuracion.programa,
  };
}

const SIN_ZONA: Zona = { desplazamiento: 0, bytes: 4, casillas: 0 };

export function disposicionDe({ estructura, universo, handles, casillas }: Configuracion): Disposicion {
  const ninguna = {
    n: SIN_ZONA,
    denso: SIN_ZONA,
    disperso: SIN_ZONA,
    generaciones: SIN_ZONA,
    palabras: SIN_ZONA,
    casillas: SIN_ZONA,
  };
  const n: Zona = { desplazamiento: 0, bytes: 4, casillas: 1 };
  switch (estructura) {
    case 'bits':
      return { ...ninguna, palabras: { desplazamiento: 0, bytes: 4, casillas: universo / 32 } };
    case 'hash':
      return { ...ninguna, n, casillas: { desplazamiento: 64, bytes: 4, casillas } };
    case 'disperso':
      return {
        ...ninguna,
        n,
        denso: { desplazamiento: 64, bytes: 4, casillas: universo },
        disperso: { desplazamiento: 64 + 4 * universo, bytes: 4, casillas: universo },
        generaciones: handles
          ? { desplazamiento: 64 + 8 * universo, bytes: 1, casillas: universo }
          : SIN_ZONA,
      };
  }
}

export function direccion(disposicion: Disposicion, region: Region, indice: number): number {
  const { desplazamiento, bytes } = disposicion[region];
  return BASE + desplazamiento + indice * bytes;
}

/** Los accesos a memoria de una lista de lecturas y escrituras de casillas. */
export function accesosDe(
  disposicion: Disposicion,
  toques: readonly {
    readonly region: Region;
    readonly indice: number;
    readonly tipo: TipoDeAcceso;
    readonly salto: boolean;
  }[],
): readonly Acceso[] {
  return toques.map(({ region, indice, tipo, salto }) => ({
    tipo,
    direccion: direccion(disposicion, region, indice),
    bytes: disposicion[region].bytes,
    salto,
  }));
}

function contenidoInicial(configuracion: Configuracion, region: RegionConCasillas): ContenidoInicial {
  if (region === 'casillas') return { tipo: 'valor', valor: VACIA };
  if (configuracion.sinLimpiar && (region === 'denso' || region === 'disperso')) {
    return {
      tipo: 'basura',
      semilla: configuracion.semilla,
      maximo: configuracion.universo,
      desplazamiento: disposicionDe(configuracion)[region].desplazamiento,
      zancada: 4,
    };
  }
  return { tipo: 'ceros' };
}

/** Lo que hay ahora en una casilla. */
export function leer(estado: EstadoDelConjunto, region: Region, indice: number): number {
  if (region === 'n') return estado.memoria.n;
  return leerCasilla(estado.memoria[region], indice, contenidoInicial(estado.configuracion, region));
}

export function iniciarConjunto(configuracion: Configuracion): EstadoDelConjunto {
  return {
    configuracion,
    memoria: { n: 0, denso: {}, disperso: {}, generaciones: {}, palabras: {}, casillas: {} },
    destruidos: [],
  };
}

/** La casilla de la tabla hash en la que se empieza a buscar `valor`: hash multiplicativo de 32 bits. */
export function casillaIdeal(valor: number, casillas: number): number {
  return Math.imul(valor, 0x9e_37_79_b1) >>> (32 - Math.log2(casillas));
}

const escritasEnOrden = (escritas: Escritas): readonly number[] =>
  Object.keys(escritas)
    .map(Number)
    .sort((una, otra) => una - otra);

/** Los elementos del conjunto, en el orden en que los guarda la estructura. */
export function elementos(estado: EstadoDelConjunto): readonly number[] {
  const { memoria } = estado;
  switch (estado.configuracion.estructura) {
    case 'disperso':
      return Array.from({ length: memoria.n }, (_, indice) => leer(estado, 'denso', indice));
    case 'bits':
      return escritasEnOrden(memoria.palabras).flatMap((palabra) =>
        Array.from({ length: 32 }, (_, bit) => bit).flatMap((bit) =>
          ((leer(estado, 'palabras', palabra) >>> bit) & 1) === 1 ? [palabra * 32 + bit] : [],
        ),
      );
    case 'hash':
      return escritasEnOrden(memoria.casillas)
        .map((casilla) => leer(estado, 'casillas', casilla))
        .filter((valor) => valor !== VACIA);
  }
}

export function esMiembro(estado: EstadoDelConjunto, valor: number): boolean {
  if (estado.configuracion.estructura !== 'disperso') return elementos(estado).includes(valor);
  const indice = leer(estado, 'disperso', valor);
  return indice < estado.memoria.n && leer(estado, 'denso', indice) === valor;
}
