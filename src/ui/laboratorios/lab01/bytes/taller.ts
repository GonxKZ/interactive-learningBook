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

/** Casillas que pide el rótulo de una variable si va en un renglón, y si se parte en dos. */
const ANCHO_DEL_ROTULO = { 1: 7, 2: 4 } as const;
type Renglones = keyof typeof ANCHO_DEL_ROTULO;

export const ALTO = { renglon: 1, ficha: 1.8, hilos: 1.4, casilla: 2, direccion: 0.8 } as const;
/** Lo que mide una variable con su rótulo. */
export const altoDe = ({ renglones }: Pick<VariableColocada, 'renglones'>): number =>
  ALTO.ficha + renglones * ALTO.renglon;

export interface VariableColocada {
  readonly nombre: string;
  readonly encima: boolean;
  /** En cuántos renglones va su rótulo. */
  readonly renglones: Renglones;
  /** Cuántos bytes tiene, y encima o debajo de qué casilla está el primero. */
  readonly bytes: number;
  readonly columna: number;
  /** Lo que ocupa con su rótulo, que si no cabe hacia la derecha va hacia la izquierda. */
  readonly desde: number;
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
  una.desde < otra.desde + otra.ancho &&
  otra.desde < una.desde + una.ancho;

/** En papel no se puede deslizar la tira. Si el programa no pasa de la mitad, solo se dibuja esa, y cabe a media página. */
export function cuantasCasillas(
  { lineas, variables }: Pick<EstadoDeBytes, 'lineas' | 'variables'>,
  medio: 'pantalla' | 'papel',
): number {
  const hasta = lineas.map((linea) => {
    if (!('en' in linea)) return 0;
    const tipo =
      'nombre' in linea ? variables.find(({ nombre }) => nombre === linea.nombre)?.tipo : undefined;
    return linea.en + (tipo === undefined ? 0 : bytesDe(tipo));
  });
  return medio === 'papel' && Math.max(0, ...hasta) <= LARGO / 2 ? LARGO / 2 : LARGO;
}

export function colocarTaller(
  { lineas, variables }: Pick<EstadoDeBytes, 'lineas' | 'variables'>,
  largo: number = LARGO,
): Taller {
  const puestas: VariableColocada[] = [];
  const seDeclara = (nombre: string): boolean =>
    lineas.some((linea) => linea.clase === 'declara' && linea.nombre === nombre);
  // Debajo suele haber dos, una al lado de otra, y sus rótulos se parten. Una sola tiene sitio de sobra.
  const deLasDeDebajo: Renglones = variables.filter(({ nombre }) => !seDeclara(nombre)).length > 1 ? 2 : 1;
  const rotulo = { arriba: 1, abajo: deLasDeDebajo } as const;
  for (const { nombre, tipo } of variables) {
    const bytes = bytesDe(tipo);
    const encima = seDeclara(nombre);
    const renglones = encima ? rotulo.arriba : rotulo.abajo;
    const ancho = Math.max(bytes, ANCHO_DEL_ROTULO[renglones]);
    const quiere = desdeDonde(lineas, nombre);
    const sitios = Array.from({ length: largo - bytes + 1 }, (_, columna) => columna).sort(
      (una, otra) => Math.abs(una - quiere) - Math.abs(otra - quiere) || una - otra,
    );
    // Con dos filas de dieciséis caben siempre: ningún programa de la mesa tiene más de cuatro variables a un lado.
    for (let fila = 0, puesta = false; !puesta; fila += 1) {
      const candidatas = sitios.map((columna) => {
        const desde = columna + ancho <= largo ? columna : columna + bytes - ancho;
        return { nombre, encima, renglones, bytes, columna, desde, ancho, fila };
      });
      const libre = candidatas.find((una) => !puestas.some((otra) => sePisan(una, otra)));
      if (libre === undefined) continue;
      puestas.push(libre);
      puesta = true;
    }
  }
  const filas = (encima: boolean): number =>
    Math.max(0, ...puestas.filter((una) => una.encima === encima).map(({ fila }) => fila + 1));
  const [arriba, abajo] = [filas(true), filas(false)];
  const tira = arriba === 0 ? 0 : arriba * altoDe({ renglones: rotulo.arriba }) + ALTO.hilos;
  const suelo = tira + ALTO.casilla + ALTO.direccion;
  return {
    variables: puestas,
    tira,
    suelo,
    alto: suelo + (abajo === 0 ? 0 : ALTO.hilos + abajo * altoDe({ renglones: rotulo.abajo })),
  };
}

/** A qué altura está el borde de arriba de una variable. */
export const alturaDe = ({ tira, suelo }: Taller, una: VariableColocada): number =>
  una.encima
    ? tira - ALTO.hilos - (una.fila + 1) * altoDe(una)
    : suelo + ALTO.hilos + una.fila * altoDe(una);

const redondo = (medida: number): number => Math.round(medida * 1000) / 1000;

/** El hilo que une un byte de una variable con su casilla de la tira. */
export function hiloDe(taller: Taller, una: VariableColocada, peso: number, casilla: number): string {
  const [x, y] = [una.columna + una.bytes - 1 - peso + 0.5, alturaDe(taller, una)];
  const ficha = una.encima ? y + altoDe(una) : y;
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
