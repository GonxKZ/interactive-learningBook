/**
 * Qué grupos de ocho bytes se ven uno a uno y cuáles van plegados. Un bloque de cien bytes con sus zonas rojas son
 * veintidós grupos, y para la cuenta solo hacen falta los que toca el acceso y aquel en el que se acaba el bloque.
 */
import { tramosDe } from '#dominio/instrumentos/ins-calcular-la-sombra/piezas.ts';
import type { Tramo } from '#dominio/instrumentos/ins-calcular-la-sombra/piezas.ts';
import {
  GRANO,
  bloqueDe,
  distanciaEntreBloques,
  valorDeSombra,
} from '#dominio/instrumentos/ins-calcular-la-sombra/sombra.ts';
import type { Acceso, Montaje } from '#dominio/instrumentos/ins-calcular-la-sombra/sombra.ts';

/** El bloque que sigue a uno de 128 bytes empieza en el 192. Hasta aquí se llega a él desde el primero. */
export const DESDE_COMO_MUCHO = 200;

/** Tres bloques, o los que hagan falta para que el acceso caiga dentro de alguno o entre dos. */
export const bloquesPara = (bytes: number, desde: number): number =>
  Math.max(3, Math.ceil((desde + GRANO) / distanciaEntreBloques(bytes)));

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

export interface Sitio {
  /** Salen siempre las mismas, y así el dibujo no cambia de alto al elegir otro acceso. */
  readonly filas: number;
  /** Las que pueden ir sin plegar. Miden como un dedo, y una plegada puede medir menos. */
  readonly sueltas: number;
  /** En cuántos sitios se puede callar algo. */
  readonly saltos: number;
}

/** Las escenas con dos bloques comparan dos historias, y en un teléfono hay menos sitio para cada una. */
export const sitioPara = ({ bloques }: Montaje): Sitio =>
  bloques === 2 ? { filas: 5, sueltas: 3, saltos: 2 } : { filas: 6, sueltas: 4, saltos: 3 };

const granoDe = (posicion: number): number => Math.floor(posicion / GRANO);
export const primeroQueToca = ({ desde }: Acceso): number => granoDe(desde);
export const ultimoQueToca = ({ desde, tamano }: Acceso): number => granoDe(desde + tamano - 1);

/** Los grupos que importan: los que toca el acceso y el último del bloque del que salió el puntero. */
const losQueImportan = ({ bytes }: Montaje, acceso: Acceso): ReadonlySet<number> =>
  new Set([primeroQueToca(acceso), ultimoQueToca(acceso), granoDe(bytes - 1)]);

/** Los seguidos que no importan van juntos en una fila. Uno solo se enseña, si hay sitio para él. */
function enFilas(
  granos: readonly number[],
  importan: ReadonlySet<number>,
  pliegaSolos: boolean,
): readonly Fila[] {
  const filas: Fila[] = [];
  let juntos: readonly number[] = [];
  const recoger = (): void => {
    if (juntos.length > 0) filas.push({ granos: juntos, plegada: pliegaSolos || juntos.length > 1 });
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

export const filasDe = ({ tramos }: Visto): readonly Fila[] => tramos.flatMap(({ filas }) => filas);
export const sinPlegar = (visto: Visto): number => filasDe(visto).filter(({ plegada }) => !plegada).length;

/** Lo que importa y, hasta llenar las filas que hay, lo que está más cerca de donde cae el acceso. */
function elegir(montaje: Montaje, acceso: Acceso, pliegaSolos: boolean): Visto {
  const importan = losQueImportan(montaje, acceso);
  const cae = primeroQueToca(acceso);
  const todos = tramosDe(montaje).map(({ id, bloque, granos }, lugar) => ({
    ...{ id, bloque, lugar },
    filas: enFilas(granos, importan, pliegaSolos),
    importa: granos.some((grano) => importan.has(grano)),
    aqui: granos.includes(cae),
  }));
  const delAcceso = todos.findIndex(({ aqui }) => aqui);
  const lejos = ({ lugar }: { readonly lugar: number }): number => Math.abs(lugar - delAcceso);
  const puestas = todos.reduce((suma, { importa, filas }) => suma + (importa ? filas.length : 0), 0);
  // Uno que no importa es siempre una fila.
  const deAlLado = todos
    .filter(({ importa }) => !importa)
    .toSorted((uno, otro) => lejos(uno) - lejos(otro))
    .slice(0, Math.max(0, sitioPara(montaje).filas - puestas));
  const elegidos = todos.filter((uno) => uno.importa || deAlLado.includes(uno));
  return {
    tramos: elegidos.map(({ id, bloque, filas, lugar }, i) => ({
      ...{ id, bloque, filas },
      salta: lugar !== (elegidos[i - 1]?.lugar ?? -1) + 1,
    })),
    sigue: elegidos.at(-1)?.lugar !== todos.length - 1,
  };
}

export function loQueSeVe(montaje: Montaje, acceso: Acceso): Visto {
  const visto = elegir(montaje, acceso, false);
  return sinPlegar(visto) > sitioPara(montaje).sueltas ? elegir(montaje, acceso, true) : visto;
}

/** Qué es cada byte de un grupo, para el que tiene un puntero al principio del primer bloque. */
export interface Casilla {
  readonly posicion: number;
  /** El bloque del que es, o `null` si es de una zona roja. */
  readonly bloque: number | null;
  readonly tocada: boolean;
}

export const casillasDe = (montaje: Montaje, { desde, tamano }: Acceso, grano: number): readonly Casilla[] =>
  Array.from({ length: GRANO }, (_, i) => {
    const posicion = grano * GRANO + i;
    const tocada = posicion >= desde && posicion < desde + tamano;
    return { posicion, bloque: bloqueDe(montaje, posicion), tocada };
  });

/** Cuántos bytes de una fila son de su bloque. En el último grupo puede haber menos de ocho. */
export const bytesDe = (montaje: Montaje, { granos }: Fila, bloque: number | null): number =>
  granos
    .flatMap((grano) => Array.from({ length: GRANO }, (_, i) => grano * GRANO + i))
    .filter((posicion) => bloqueDe(montaje, posicion) === bloque).length;

/** Los valores de sombra de una fila plegada, sin repetir: todos iguales, o el último distinto. */
export const sombrasDeFila = (montaje: Montaje, { granos }: Fila): readonly number[] => [
  ...new Set(granos.map((grano) => valorDeSombra(montaje, grano * GRANO))),
];
