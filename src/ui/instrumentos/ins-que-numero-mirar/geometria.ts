/**
 * Dónde cae cada cosa en el dibujo de las cuentas de memoria. Los números los calcula el motor: aquí se decide
 * en qué fila y en qué columna va cada trozo, y qué copias se cuentan juntas.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import {
  MIB_POR_TROZO,
  cuentaDelGrupo,
  cuentasDe,
  ocupada,
} from '#dominio/instrumentos/ins-que-numero-mirar/cuentas.ts';
import type { Cuentas } from '#dominio/instrumentos/ins-que-numero-mirar/cuentas.ts';
import type { Estado } from '#dominio/instrumentos/ins-que-numero-mirar/motor.ts';
import { escritor } from '#dominio/texto/numeros.ts';

const enDecimas = escritor({ maximumFractionDigits: 1 });
export const enMib = (mib: number): string => `${enDecimas(mib)} MiB`;
export const soloNumero = enDecimas;

/**
 * Un trozo de la memoria física. Es una barra que cruza las filas de todas las copias que lo ven, y por eso en
 * cada fila cae la parte que le toca a esa copia.
 */
export interface Barra {
  readonly id: IdPieza;
  readonly trozo: number;
  /** En qué parte de la tabla está. */
  readonly columna: number;
  /** De la primera fila que lo ve a la última, y cuáles de ellas lo ven. */
  readonly desde: number;
  readonly filas: readonly boolean[];
  readonly cuantas: number;
}

export function barrasDe({ procesos }: Pick<Estado, 'procesos'>): readonly Barra[] {
  const vistas = new Map<number, { readonly columna: number; readonly filas: number[] }>();
  for (const [fila, { trozos }] of procesos.entries()) {
    for (const [columna, trozo] of trozos.entries()) {
      const suya = vistas.get(trozo) ?? { columna, filas: [] };
      suya.filas.push(fila);
      vistas.set(trozo, suya);
    }
  }
  return [...vistas]
    .map(([trozo, { columna, filas }]): Barra => {
      const [desde = 0] = filas;
      const hasta = filas.at(-1) ?? desde;
      return {
        id: `trozo-${trozo}`,
        trozo,
        columna,
        desde,
        filas: Array.from({ length: hasta - desde + 1 }, (_, n) => filas.includes(desde + n)),
        cuantas: filas.length,
      };
    })
    .sort((una, otra) => una.columna - otra.columna || una.trozo - otra.trozo);
}

/** Las filas seguidas de una barra que ven su trozo. Entre dos tramos pasa por detrás de copias que no lo ven. */
export interface TramoDeBarra {
  readonly desde: number;
  readonly cuantas: number;
}

export function tramosDeLaBarra({ desde, filas }: Pick<Barra, 'desde' | 'filas'>): readonly TramoDeBarra[] {
  const seguidas: { readonly desde: number; cuantas: number }[] = [];
  for (const [n, laVe] of filas.entries()) {
    if (!laVe) continue;
    const ultimo = seguidas.at(-1);
    if (ultimo !== undefined && ultimo.desde + ultimo.cuantas === desde + n) ultimo.cuantas += 1;
    else seguidas.push({ desde: desde + n, cuantas: 1 });
  }
  return seguidas;
}

/** Varias copias con las mismas cuentas, que se dicen una sola vez. */
export interface MismasCuentas {
  readonly copias: readonly number[];
  readonly cuentas: Cuentas;
}

export function cuentasJuntas(estado: Estado): readonly MismasCuentas[] {
  const juntas = new Map<string, { readonly copias: number[]; readonly cuentas: Cuentas }>();
  for (const { n } of estado.procesos) {
    const cuentas = cuentasDe(estado, n);
    if (cuentas === null) continue;
    // Las centésimas que se pierden al dividir no las separan: se comparan como se escriben.
    const clave = [cuentas.residente, cuentas.proporcional, cuentas.unica].map(enDecimas).join(' ');
    const suyas = juntas.get(clave) ?? { copias: [], cuentas };
    suyas.copias.push(n);
    juntas.set(clave, suyas);
  }
  return [...juntas.values()];
}

/** «1 a 4», «1 y 4», «1, 3 y 4», «1 a 3 y 6». */
export function escribirCopias(copias: readonly number[]): string {
  const tramos: { readonly desde: number; hasta: number }[] = [];
  for (const n of copias) {
    const ultimo = tramos.at(-1);
    if (ultimo?.hasta === n - 1) ultimo.hasta = n;
    else tramos.push({ desde: n, hasta: n });
  }
  const escritos = tramos.flatMap(({ desde, hasta }) =>
    hasta - desde < 2 ? [...new Set([desde, hasta])].map(String) : [`${desde} a ${hasta}`],
  );
  const ultimo = escritos.pop() ?? '';
  return escritos.length === 0 ? ultimo : `${escritos.join(', ')} y ${ultimo}`;
}

/** Un trozo de una barra que se lee por lo que mide: de qué es y qué parte ocupa. */
export interface Tramo {
  readonly que: 'sistema' | 'grupo' | 'tabla' | 'propia' | 'archivos';
  readonly mib: number;
  /** De 0 a 1, sobre lo que mide la barra entera. */
  readonly parte: number;
}

const tramos = (total: number, partes: readonly (readonly [Tramo['que'], number])[]): readonly Tramo[] =>
  partes.filter(([, mib]) => mib > 0).map(([que, mib]) => ({ que, mib, parte: mib / total }));

/** Lo que puede llegar a gastar el grupo: su máximo o, si no tiene, lo que deja libre el sistema. */
export const topeDelGrupo = ({ maximo, total, sistema }: Estado): number =>
  Math.min(maximo ?? Infinity, total - sistema);

/** El grupo por dentro: cada trozo de la tabla una vez, lo que cada copia tiene para ella y los archivos. */
export function tramosDelGrupo(estado: Estado): readonly Tramo[] {
  const suya = estado.procesos.length * estado.propia;
  return tramos(topeDelGrupo(estado), [
    ['tabla', ocupada(estado) - suya],
    ['propia', suya],
    ['archivos', estado.cache],
  ]);
}

export const tramosDeLaMaquina = (estado: Estado): readonly Tramo[] =>
  tramos(estado.total, [
    ['sistema', estado.sistema],
    ['grupo', cuentaDelGrupo(estado)],
  ]);

/** Lo que mide a lo ancho lo que cada copia tiene para ella, si un trozo de la tabla mide 1. */
export const anchoDeLoSuyo = ({ propia }: Pick<Estado, 'propia'>): number => propia / MIB_POR_TROZO;
