/** Ciento veintiocho bytes en granos de 16, cada grano con su etiqueta, y los punteros que llevan una copia. */
import type { Azar, Tirada } from '#dominio/azar/azar.ts';
import { tirarEntero } from '#dominio/azar/azar.ts';

export const GRANO = 16;
export const GRANOS = 8;
export const BYTES = GRANO * GRANOS;
export const ETIQUETAS = 16;
/** Los punteros se llaman como las letras. Cuando se acaban, no se puede pedir más. */
export const NOMBRES = 'ABCDEFGH';

/** Cómo se saca una etiqueta: una cualquiera, o una que no sea la que había ni la de los granos de los lados. */
export type Regla = 'cualquiera' | 'distinta';

export interface Grano {
  readonly etiqueta: number;
  /** El puntero con el que se pidió, o `null` si está libre. */
  readonly dueno: string | null;
}

export interface Puntero {
  readonly nombre: string;
  /** Grano en el que empieza su bloque. */
  readonly grano: number;
  readonly bytes: number;
  readonly etiqueta: number;
  /** Falso desde que se libera su bloque. El puntero sigue existiendo. */
  readonly vivo: boolean;
}

export type Accion =
  | { readonly tipo: 'pedir'; readonly bytes: number }
  | { readonly tipo: 'liberar'; readonly puntero: string }
  /** Lee el byte que está a esa distancia del principio del bloque. */
  | { readonly tipo: 'usar'; readonly puntero: string; readonly byte: number }
  /** Alguien pide el sitio que dejó ese puntero y lo devuelve. */
  | { readonly tipo: 'reutilizar'; readonly puntero: string };

export interface Uso {
  readonly puntero: string;
  readonly byte: number;
  /** Si el byte es de su bloque y el bloque sigue vivo. */
  readonly correcto: boolean;
  readonly coincide: boolean;
}

export interface Configuracion {
  readonly semilla: number;
  readonly regla: Regla;
  /** Lo que ocurre si nadie interviene. */
  readonly guion: readonly Accion[];
}

export interface Estado {
  readonly azar: Azar;
  readonly regla: Regla;
  readonly guion: readonly Accion[];
  /** Cuántas acciones del guion se han hecho ya. */
  readonly hechas: number;
  readonly granos: readonly Grano[];
  readonly punteros: readonly Puntero[];
  readonly usos: readonly Uso[];
}

export const cuantosGranos = (bytes: number): number => Math.ceil(bytes / GRANO);

export const punteroDe = (estado: Estado, nombre: string): Puntero | undefined =>
  estado.punteros.find((puntero) => puntero.nombre === nombre);

export const granosDe = ({ grano, bytes }: Puntero): readonly number[] =>
  Array.from({ length: cuantosGranos(bytes) }, (_, i) => grano + i);

/** El grano en el que cae un byte contado desde el principio del bloque, o `null` si no está dibujado. */
export function granoDelByte({ grano }: Puntero, byte: number): number | null {
  const direccion = grano * GRANO + byte;
  return direccion >= 0 && direccion < BYTES ? Math.floor(direccion / GRANO) : null;
}

/** Si nadie más tiene el sitio que dejó un puntero liberado. */
export const sitioLibre = (estado: Estado, puntero: Puntero): boolean =>
  !puntero.vivo && granosDe(puntero).every((grano) => estado.granos[grano]?.dueno === null);

export const equivocados = ({ usos }: Estado): readonly Uso[] => usos.filter((uso) => !uso.correcto);
export const avisos = (estado: Estado): number => equivocados(estado).filter((uso) => !uso.coincide).length;
export const callados = (estado: Estado): number => equivocados(estado).filter((uso) => uso.coincide).length;

/** El primer sitio en el que caben tantos granos seguidos. */
export function hueco(granos: readonly Grano[], cuantos: number): number | null {
  for (let grano = 0; grano + cuantos <= granos.length; grano += 1)
    if (granos.slice(grano, grano + cuantos).every(({ dueno }) => dueno === null)) return grano;
  return null;
}

/**
 * La etiqueta que dejó `free` en un hueco, si es la misma en todos sus granos. Quien lo pide se la queda,
 * porque sacando otra podría volver la del puntero viejo. No vale si la lleva un vecino y la regla lo evita.
 */
export function etiquetaDejada({ granos, punteros, regla }: Estado, desde: number, cuantos: number) {
  const hasta = desde + cuantos;
  const usados = new Set(punteros.flatMap(granosDe));
  const dejadas = new Set(granos.slice(desde, hasta).map(({ etiqueta }) => etiqueta));
  const [etiqueta] = dejadas;
  const deUnaVez = granos.slice(desde, hasta).every((_, i) => usados.has(desde + i)) && dejadas.size === 1;
  if (etiqueta === undefined || !deUnaVez) return null;
  const alLado = [granos[desde - 1]?.etiqueta, granos[hasta]?.etiqueta];
  return regla === 'distinta' && alLado.includes(etiqueta) ? null : etiqueta;
}

/** Saca la etiqueta de unos granos seguidos según la regla. */
export function sacarEtiqueta(estado: Estado, desde: number, cuantos: number): Tirada<number> {
  const prohibidas =
    estado.regla === 'cualquiera'
      ? []
      : estado.granos.slice(Math.max(desde - 1, 0), desde + cuantos + 1).map(({ etiqueta }) => etiqueta);
  const permitidas = Array.from({ length: ETIQUETAS }, (_, etiqueta) => etiqueta).filter(
    (etiqueta) => !prohibidas.includes(etiqueta),
  );
  const { valor, azar } = tirarEntero(estado.azar, 0, permitidas.length - 1);
  return { valor: permitidas[valor] ?? 0, azar };
}
