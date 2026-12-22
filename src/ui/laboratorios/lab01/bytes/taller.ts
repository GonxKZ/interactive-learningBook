/**
 * Dónde va cada cosa alrededor de la tira. Las variables que se guardan van encima y las que se leen, debajo, cada una
 * lo más cerca que puede de los bytes que usa. Así se ve de un vistazo si los hilos se cruzan o caen rectos.
 *
 * A lo ancho se cuenta en casillas de la tira y a lo alto, en `rem`.
 */
import { LARGO } from '#dominio/laboratorios/lab01/bytes/estado.ts';
import type { EstadoDeBytes, Linea } from '#dominio/laboratorios/lab01/bytes/estado.ts';
import type { Huella } from '#dominio/laboratorios/lab01/bytes/norma.ts';
import { cuantosMueve } from '#dominio/laboratorios/lab01/bytes/programa.ts';
import { bytesDe } from '#dominio/laboratorios/lab01/bytes/tipos.ts';

/** Con menos casillas, el nombre y el valor de la variable no caben a su lado. */
const HUECO_MINIMO = 4;

export const ALTO = { rotulo: 1.9, ficha: 1.8, hilos: 1.5, casilla: 2, direccion: 0.8 } as const;
const ALTO_DE_VARIABLE = ALTO.rotulo + ALTO.ficha;

export interface VariableColocada {
  readonly nombre: string;
  readonly encima: boolean;
  /** Cuántos bytes tiene. */
  readonly bytes: number;
  /** La primera casilla que ocupa, y cuántas. */
  readonly columna: number;
  readonly ancho: number;
  /** Contando desde la tira. */
  readonly fila: number;
}

export interface Taller {
  readonly variables: readonly VariableColocada[];
  /** A qué altura empieza la tira, dónde acaba y cuánto mide todo. */
  readonly tira: number;
  readonly suelo: number;
  readonly alto: number;
}

const desdeDonde = (lineas: readonly Linea[], nombre: string): number => {
  const suya = lineas.find(
    (linea) => (linea.clase === 'guarda' || linea.clase === 'lee') && linea.nombre === nombre,
  );
  return suya !== undefined && 'en' in suya ? suya.en : 0;
};

const sePisan = (una: VariableColocada, otra: VariableColocada): boolean =>
  una.encima === otra.encima &&
  una.fila === otra.fila &&
  una.columna < otra.columna + otra.ancho &&
  otra.columna < una.columna + una.ancho;

export function colocarTaller({ lineas, variables }: Pick<EstadoDeBytes, 'lineas' | 'variables'>): Taller {
  const puestas: VariableColocada[] = [];
  for (const { nombre, tipo } of variables) {
    const bytes = bytesDe(tipo);
    const ancho = Math.max(bytes, HUECO_MINIMO);
    const quiere = Math.min(desdeDonde(lineas, nombre), LARGO - ancho);
    const encima = lineas.some((linea) => linea.clase === 'declara' && linea.nombre === nombre);
    const sitios = Array.from({ length: LARGO - ancho + 1 }, (_, columna) => columna).sort(
      (una, otra) => Math.abs(una - quiere) - Math.abs(otra - quiere) || una - otra,
    );
    // Con dos filas de dieciséis caben siempre: ningún programa de la mesa tiene más de cuatro variables a un lado.
    for (let fila = 0, puesta = false; !puesta; fila += 1) {
      const candidatas = sitios.map((columna) => ({ nombre, encima, bytes, columna, ancho, fila }));
      const libre = candidatas.find((una) => !puestas.some((otra) => sePisan(una, otra)));
      if (libre === undefined) continue;
      puestas.push(libre);
      puesta = true;
    }
  }
  const filas = (encima: boolean): number =>
    Math.max(0, ...puestas.filter((una) => una.encima === encima).map(({ fila }) => fila + 1));
  const [arriba, abajo] = [filas(true), filas(false)];
  const tira = arriba === 0 ? 0 : arriba * ALTO_DE_VARIABLE + ALTO.hilos;
  const suelo = tira + ALTO.casilla + ALTO.direccion;
  return {
    variables: puestas,
    tira,
    suelo,
    alto: suelo + (abajo === 0 ? 0 : ALTO.hilos + abajo * ALTO_DE_VARIABLE),
  };
}

/** A qué altura está el borde de arriba de una variable. */
export const alturaDe = ({ tira, suelo }: Taller, { encima, fila }: VariableColocada): number =>
  encima ? tira - ALTO.hilos - (fila + 1) * ALTO_DE_VARIABLE : suelo + ALTO.hilos + fila * ALTO_DE_VARIABLE;

const redondo = (medida: number): number => Math.round(medida * 1000) / 1000;

/** El hilo que une un byte de una variable con su casilla de la tira. */
export function hiloDe(taller: Taller, una: VariableColocada, peso: number, casilla: number): string {
  const [x, y] = [una.columna + una.bytes - 1 - peso + 0.5, alturaDe(taller, una)];
  const ficha = una.encima ? y + ALTO_DE_VARIABLE : y;
  const borde = una.encima ? taller.tira : taller.suelo;
  const medio = redondo((taller.tira === borde ? borde - ALTO.hilos + borde : 2 * borde + ALTO.hilos) / 2);
  const llega = casilla + 0.5;
  return `M${String(x)} ${String(redondo(ficha))}C${String(x)} ${String(medio)} ${String(llega)} ${String(medio)} ${String(llega)} ${String(redondo(borde))}`;
}

/** A qué trozo pertenece cada casilla. Los que se escribieron de una vez van unidos; `null` si nadie la ha escrito. */
export function lotesDe(memoria: readonly { readonly huella: Huella }[]): readonly (number | null)[] {
  let [lote, anterior] = [-1, ''];
  return memoria.map(({ huella }) => {
    const suya = huella === null ? '' : `${huella.tipo} ${String(huella.desde)}`;
    if (suya !== anterior && suya !== '') lote += 1;
    anterior = suya;
    return huella === null ? null : lote;
  });
}

/** Las casillas que usa la línea que toca o, si no usa ninguna, la última que las usó: las que hay que tener a la vista. */
export function casillasALaVista(estado: EstadoDeBytes): readonly [number, number] {
  const { lineas, linea } = estado;
  const usa = (una: Linea | undefined): boolean => una !== undefined && 'en' in una;
  const cual = usa(lineas[linea])
    ? linea
    : [lineas.findLastIndex((una, numero) => numero < linea && usa(una)), lineas.findIndex(usa)].find(
        (numero) => numero >= 0,
      );
  const suya = cual === undefined ? undefined : lineas[cual];
  return suya !== undefined && 'en' in suya ? [suya.en, suya.en + cuantosMueve(estado, suya)] : [0, 1];
}

/** Qué se puede esperar del programa, según lo que ha dicho C hasta ahora. */
export function comoLoVeC({ reglas }: EstadoDeBytes): 'por-ver' | 'definido' | 'dudoso' | 'indefinido' {
  if (reglas.some((regla) => regla === 'desalineado' || regla === 'otro-tipo')) return 'indefinido';
  if (reglas.includes('a-caballo')) return 'dudoso';
  return reglas.every((regla) => regla === null) ? 'por-ver' : 'definido';
}
