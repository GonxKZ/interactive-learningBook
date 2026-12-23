/** Las cuentas del dibujo: en qué orden va la cola, dónde se puede cortar y qué quedaría al cortar ahí. */
import {
  dictaminar,
  encender,
  escriturasDe,
} from '#dominio/instrumentos/ins-corte-de-luz-en-el-diario/disco.ts';
import type {
  Configuracion,
  Dictamen,
  IdEscritura,
  Sitio,
} from '#dominio/instrumentos/ins-corte-de-luz-en-el-diario/disco.ts';
import type { Accion, Estado } from '#dominio/instrumentos/ins-corte-de-luz-en-el-diario/historia.ts';
import { BARRERAS, primeraTras } from '#dominio/instrumentos/ins-corte-de-luz-en-el-diario/piezas.ts';
import type { Barrera } from '#dominio/instrumentos/ins-corte-de-luz-en-el-diario/piezas.ts';

/**
 * La cola como se dibuja: primero lo que ha llegado y después lo que falta. Dentro de cada parte, en el orden en que
 * lo mandó el sistema. Así, en cualquier punto, lo de antes está en el disco y lo de después se pierde.
 */
export function colaDe({
  configuracion,
  llegadas,
}: Pick<Estado, 'configuracion' | 'llegadas'>): readonly IdEscritura[] {
  const todas = escriturasDe(configuracion).map(({ id }) => id);
  return [...todas.filter((id) => llegadas.includes(id)), ...todas.filter((id) => !llegadas.includes(id))];
}

/** Lo que hay que hacer desde el principio para que la luz se vaya con las `cuantas` primeras de la cola escritas. */
export const cortarTras = (cola: readonly IdEscritura[], cuantas: number): readonly Accion[] => [
  ...cola.slice(0, cuantas).map((escritura) => ({ tipo: 'llega', escritura }) as const),
  { tipo: 'cortar' },
];

/** Cómo quedaría todo, después de encender, si la luz se fuera con las `cuantas` primeras escritas. */
export const siSeCortaTras = (
  configuracion: Configuracion,
  cola: readonly IdEscritura[],
  cuantas: number,
): Dictamen => dictaminar(encender(configuracion, cola.slice(0, cuantas)).disco);

/** La barrera que hay delante de una escritura de la cola, si hay alguna. */
export function barreraAntesDe(
  configuracion: Configuracion,
  cola: readonly IdEscritura[],
  lugar: number,
): Barrera | null {
  const tandas = new Map(escriturasDe(configuracion).map(({ id, tanda }) => [id, tanda]));
  const tanda = (id: IdEscritura | undefined): number | null =>
    id === undefined ? null : (tandas.get(id) ?? null);
  const suya = tanda(cola[lugar]);
  if (suya === null) return null;
  const esLaPrimera = cola.slice(0, lugar).every((id) => (tanda(id) ?? -1) < suya);
  if (!esLaPrimera) return null;
  return BARRERAS.find((barrera) => tanda(primeraTras(configuracion, barrera) ?? undefined) === suya) ?? null;
}

/** Un renglón del diario y, si es una copia, el bloque al que va. */
export interface Apunte {
  readonly id: Exclude<IdEscritura, Sitio>;
  readonly copiaDe: Sitio | null;
}

const APUNTES: readonly Apunte[] = [
  { id: 'lista', copiaDe: null },
  { id: 'copia-mapa', copiaDe: 'mapa' },
  { id: 'copia-inodo', copiaDe: 'inodo' },
  { id: 'copia-datos', copiaDe: 'datos' },
  { id: 'confirmacion', copiaDe: null },
];

/** Los renglones que tiene el diario con esta manera de guardar, de arriba abajo. */
export function apuntesDe(configuracion: Configuracion): readonly Apunte[] {
  const escritas = new Set(escriturasDe(configuracion).map(({ id }) => id));
  return APUNTES.filter(({ id }) => escritas.has(id));
}

/** Cuál de los cortes, dados de arriba abajo, queda más cerca de una altura. */
export function corteMasCercano(alturas: readonly number[], altura: number): number {
  const lejania = alturas.map((suya) => Math.abs(suya - altura));
  return Math.max(0, lejania.indexOf(Math.min(...lejania)));
}
