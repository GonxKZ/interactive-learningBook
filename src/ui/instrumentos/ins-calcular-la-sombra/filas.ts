/**
 * Qué grupos de ocho bytes se ven uno a uno y cuáles van plegados. Un bloque de cien bytes con sus zonas rojas son
 * veintidós grupos, y para la cuenta solo hacen falta los que rodean al acceso y aquel en el que se acaba el bloque.
 */
import { tramosDe } from '#dominio/instrumentos/ins-calcular-la-sombra/piezas.ts';
import type { Tramo } from '#dominio/instrumentos/ins-calcular-la-sombra/piezas.ts';
import {
  GRANO,
  distanciaEntreBloques,
  valorDeSombra,
} from '#dominio/instrumentos/ins-calcular-la-sombra/sombra.ts';
import type { Acceso, Montaje } from '#dominio/instrumentos/ins-calcular-la-sombra/sombra.ts';

/** Una fila es un grupo suelto o varios plegados en una. */
export interface Fila {
  readonly granos: readonly number[];
  readonly plegada: boolean;
}

export interface TramoVisto extends Pick<Tramo, 'id' | 'bloque'> {
  readonly filas: readonly Fila[];
  /** Si antes de él se ha quedado algo sin dibujar. */
  readonly salta: boolean;
}

export interface Visto {
  readonly tramos: readonly TramoVisto[];
  /** Si queda algo después del último. */
  readonly sigue: boolean;
}

/** Las que caben en un teléfono con su cuenta al lado. */
export const FILAS_COMO_MUCHO = 7;

const granoDe = (posicion: number): number => Math.floor(posicion / GRANO);
export const primeroQueToca = ({ desde }: Acceso): number => granoDe(desde);
export const ultimoQueToca = ({ desde, tamano }: Acceso): number => granoDe(desde + tamano - 1);

/** Los grupos que importan: los que toca el acceso, sus vecinos y el último del bloque del que salió el puntero. */
function losQueImportan({ bytes }: Montaje, acceso: Acceso, vecinos: number): ReadonlySet<number> {
  const [desde, hasta] = [primeroQueToca(acceso) - vecinos, ultimoQueToca(acceso) + vecinos];
  const cerca = Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i);
  return new Set([...cerca, granoDe(bytes - 1)]);
}

/** Los seguidos que no importan van juntos en una fila. Si es uno solo, se enseña: plegarlo no ahorraría nada. */
function enFilas(granos: readonly number[], importan: ReadonlySet<number>): readonly Fila[] {
  const filas: Fila[] = [];
  let juntos: readonly number[] = [];
  const recoger = (): void => {
    if (juntos.length > 0) filas.push({ granos: juntos, plegada: juntos.length > 1 });
    juntos = [];
  };
  for (const grano of granos) {
    if (!importan.has(grano)) {
      juntos = [...juntos, grano];
      continue;
    }
    recoger();
    filas.push({ granos: [grano], plegada: false });
  }
  recoger();
  return filas;
}

const cuantasFilas = ({ tramos }: Visto): number =>
  tramos.reduce((suma, { filas }) => suma + filas.length, 0);

interface Medida {
  /** Cuántos grupos se ven sueltos a cada lado del acceso. */
  readonly vecinos: number;
  /** Cuántos tramos que no importan se enseñan a cada lado de los que sí. */
  readonly margen: number;
  /** Si los que quedan entre dos que importan se enseñan o se saltan. */
  readonly entremedias: boolean;
}

/** De la que más enseña a la que menos. */
const MEDIDAS: readonly Medida[] = [
  { vecinos: 1, margen: 1, entremedias: true },
  { vecinos: 1, margen: 0, entremedias: true },
  { vecinos: 1, margen: 0, entremedias: false },
];
/** Dos filas para el final del bloque y cuatro para un acceso a caballo entre dos grupos: cabe siempre. */
const LA_MENOR: Medida = { vecinos: 0, margen: 0, entremedias: false };

function conMedida(montaje: Montaje, acceso: Acceso, { vecinos, margen, entremedias }: Medida): Visto {
  const importan = losQueImportan(montaje, acceso, vecinos);
  const todos = tramosDe(montaje).map(({ id, bloque, granos }, lugar) => ({
    ...{ id, bloque, lugar },
    filas: enFilas(granos, importan),
    importa: granos.some((grano) => importan.has(grano)),
  }));
  const primero = todos.findIndex(({ importa }) => importa) - margen;
  const ultimo = todos.findLastIndex(({ importa }) => importa) + margen;
  const elegidos = todos.filter(
    ({ lugar, importa }) => importa || (entremedias && lugar >= primero && lugar <= ultimo),
  );
  return {
    tramos: elegidos.map(({ id, bloque, filas, lugar }, i) => ({
      ...{ id, bloque, filas },
      salta: lugar !== (elegidos[i - 1]?.lugar ?? -1) + 1,
    })),
    sigue: elegidos.at(-1)?.lugar !== todos.length - 1,
  };
}

export const loQueSeVe = (montaje: Montaje, acceso: Acceso): Visto =>
  MEDIDAS.map((medida) => conMedida(montaje, acceso, medida)).find(
    (visto) => cuantasFilas(visto) <= FILAS_COMO_MUCHO,
  ) ?? conMedida(montaje, acceso, LA_MENOR);

/** Qué es cada byte de un grupo, para el que tiene un puntero al principio del primer bloque. */
export interface Casilla {
  readonly posicion: number;
  /** El bloque del que es, o `null` si es de una zona roja. */
  readonly bloque: number | null;
  readonly tocada: boolean;
}

export function casillasDe(montaje: Montaje, { desde, tamano }: Acceso, grano: number): readonly Casilla[] {
  const entre = distanciaEntreBloques(montaje.bytes);
  return Array.from({ length: GRANO }, (_, i) => {
    const posicion = grano * GRANO + i;
    const bloque = Math.floor(posicion / entre);
    const suya = bloque >= 0 && bloque < montaje.bloques && posicion - bloque * entre < montaje.bytes;
    return {
      posicion,
      bloque: suya ? bloque : null,
      tocada: posicion >= desde && posicion < desde + tamano,
    };
  });
}

/** Los valores de sombra de una fila plegada, sin repetir: todos iguales, o el último distinto. */
export const sombrasDeFila = (montaje: Montaje, { granos }: Fila): readonly number[] => [
  ...new Set(granos.map((grano) => valorDeSombra(montaje, grano * GRANO))),
];
