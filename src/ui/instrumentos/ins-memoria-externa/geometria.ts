/** Qué se pinta en cada casilla de la tabla y en qué orden van los bloques que hay cerca. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { bloqueDe, motor } from '#dominio/instrumentos/ins-memoria-externa/motor.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-memoria-externa/motor.ts';

/** Si leer un dato obligó a hacer un viaje o lo trajo gratis otro. */
export type Coste = 'viaje' | 'gratis';

const yaContados = new WeakMap<readonly number[], ReadonlyMap<number, Coste>>();

/**
 * Lo que cuesta leer cada dato. El motor solo guarda los totales, así que se le hace leer la tabla entera, dato a
 * dato. Sale lo mismo si se avanza de otra manera, porque el orden de las lecturas no cambia.
 */
export function costes({ configuracion, orden }: Estado): ReadonlyMap<number, Coste> {
  const contados = yaContados.get(orden);
  if (contados !== undefined) return contados;
  const nuevos = new Map<number, Coste>();
  let estado = motor.iniciar(configuracion);
  for (const dato of orden) {
    const { estado: despues } = motor.reducir(estado, { tipo: 'leer' });
    nuevos.set(dato, despues.viajes > estado.viajes ? 'viaje' : 'gratis');
    estado = despues;
  }
  yaContados.set(orden, nuevos);
  return nuevos;
}

export interface Casilla {
  readonly id: IdPieza;
  readonly dato: number;
  /** `null` mientras no se haya leído. */
  readonly coste: Coste | null;
  /** Es la última lectura. */
  readonly ahora: boolean;
}

export interface BloqueDibujado {
  readonly id: IdPieza;
  readonly numero: number;
  readonly cerca: boolean;
  readonly casillas: readonly Casilla[];
}

/** La tabla, fila detrás de fila y cortada en bloques, como está en la memoria lejana. */
export function tablaDe(estado: Estado): readonly BloqueDibujado[] {
  const { configuracion, orden, hechas, cerca } = estado;
  const suCoste = costes(estado);
  const leidos = new Set(orden.slice(0, hechas));
  const ultimo = orden[hechas - 1];
  const conCopia = new Set(cerca.map(({ bloque }) => bloque));
  const bloques = new Map<number, Casilla[]>();
  for (let dato = 0; dato < orden.length; dato += 1) {
    const numero = bloqueDe(dato, configuracion);
    const casilla: Casilla = {
      id: `lejos/${numero}/${dato}`,
      dato,
      coste: leidos.has(dato) ? (suCoste.get(dato) ?? null) : null,
      ahora: dato === ultimo,
    };
    bloques.set(numero, [...(bloques.get(numero) ?? []), casilla]);
  }
  return [...bloques].map(([numero, casillas]) => ({
    id: `lejos/${numero}`,
    numero,
    cerca: conCopia.has(numero),
    casillas,
  }));
}

export interface Hueco {
  /** Lo que hay en él, o `null` si está libre. */
  readonly bloque: number | null;
  /** El que se olvidará si hace falta sitio. */
  readonly siguienteEnIrse: boolean;
  /** Cuál de sus datos se acaba de leer, contando desde el principio del bloque. */
  readonly leido: number | null;
}

/** Los huecos de la memoria de cerca. Van por orden de uso: el recién usado, el primero. */
export function huecosDe({ cerca, configuracion, orden, hechas }: Estado): readonly Hueco[] {
  const { caben, porBloque } = configuracion;
  const ultimo = orden[hechas - 1];
  const porUso = [...cerca].sort((una, otra) => otra.usado - una.usado);
  return Array.from({ length: caben }, (_, lugar): Hueco => {
    const bloque = porUso[lugar]?.bloque ?? null;
    const suyo = ultimo !== undefined && bloque === bloqueDe(ultimo, configuracion);
    return {
      bloque,
      siguienteEnIrse: bloque !== null && cerca.length === caben && lugar === caben - 1,
      leido: suyo ? ultimo % porBloque : null,
    };
  });
}

/** Una tabla de hasta ocho filas y ocho columnas cabe entera con casillas que se aciertan con el dedo. */
export const cabeEntera = ({ filas, columnas }: Configuracion): boolean => filas <= 8 && columnas <= 8;
