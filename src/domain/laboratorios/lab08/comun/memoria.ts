/**
 * Lo que una operación hace con la memoria, contado como lo cuenta el procesador.
 *
 * Cada estructura del laboratorio vive en un espacio de direcciones de bytes. Una operación es la
 * lista de lecturas y escrituras que hace, en orden, y de ella salen todos los contadores: no hay
 * ninguno que se escriba aparte. Así, si el dibujo enciende tres líneas, es porque la traza toca tres.
 */

export type TipoDeAcceso = 'lectura' | 'escritura';

/** Una lectura o una escritura de unos bytes seguidos. */
export interface Acceso {
  readonly tipo: TipoDeAcceso;
  readonly direccion: number;
  readonly bytes: number;
  /**
   * La dirección sale de un apunte, un índice o un puntero, que la operación acaba de leer de la propia
   * estructura: `denso[disperso[x]]`, el hijo izquierdo de un nodo, el siguiente de una lista. El
   * procesador no puede pedirla hasta tener el apunte. Es un salto de puntero. Leer `denso[n - 1]` no
   * lo es, porque `n` cuenta elementos y no apunta a ninguno.
   */
  readonly salto: boolean;
}

/** Lo que cuesta una operación, o varias, en memoria. */
export interface Cuentas {
  readonly comparaciones: number;
  /** Accesos que fallan en la caché: los cuenta el motor de caché del laboratorio 2. */
  readonly fallos: number;
  readonly lecturas: number;
  readonly escrituras: number;
  readonly saltos: number;
  /** Líneas distintas que toca. Cada una es un viaje de la memoria a la caché si no estaba ya. */
  readonly lineas: number;
  /** Bytes distintos que lee o escribe de verdad. */
  readonly bytesUtiles: number;
  /** Bytes que viajan si cada línea tocada se trae entera: `lineas` por el tamaño de línea. */
  readonly bytesTraidos: number;
}

/** Números de las líneas que tocan los accesos, sin repetir y de menor a mayor. */
export function lineasTocadas(accesos: readonly Acceso[], bytesPorLinea: number): readonly number[] {
  const lineas = new Set<number>();
  for (const { direccion, bytes } of accesos) {
    const ultima = Math.floor((direccion + bytes - 1) / bytesPorLinea);
    for (let linea = Math.floor(direccion / bytesPorLinea); linea <= ultima; linea += 1) lineas.add(linea);
  }
  return [...lineas].sort((una, otra) => una - otra);
}

/** Cuántos bytes distintos tocan los accesos. Los tramos que se pisan se cuentan una vez. */
export function bytesDistintos(accesos: readonly Acceso[]): number {
  let suma = 0;
  let hasta = 0;
  for (const { direccion, bytes } of accesos.toSorted((uno, otro) => uno.direccion - otro.direccion)) {
    const final = direccion + bytes;
    suma += Math.max(0, final - Math.max(direccion, hasta));
    hasta = Math.max(hasta, final);
  }
  return suma;
}

/** Lo que no sale de la lista de accesos: lo cuenta el algoritmo o la caché. */
export interface Aparte {
  readonly comparaciones: number;
  readonly fallos: number;
}

export function contar(
  accesos: readonly Acceso[],
  { comparaciones, fallos }: Aparte,
  bytesPorLinea: number,
): Cuentas {
  const lineas = lineasTocadas(accesos, bytesPorLinea).length;
  return {
    comparaciones,
    fallos,
    lecturas: accesos.filter(({ tipo }) => tipo === 'lectura').length,
    escrituras: accesos.filter(({ tipo }) => tipo === 'escritura').length,
    saltos: accesos.filter(({ salto }) => salto).length,
    lineas,
    bytesUtiles: bytesDistintos(accesos),
    bytesTraidos: lineas * bytesPorLinea,
  };
}

/** Las cuentas de dos tramos de trabajo seguidos. Las líneas de cada tramo se cuentan por separado. */
export function sumarCuentas(una: Cuentas, otra: Cuentas): Cuentas {
  return {
    comparaciones: una.comparaciones + otra.comparaciones,
    fallos: una.fallos + otra.fallos,
    lecturas: una.lecturas + otra.lecturas,
    escrituras: una.escrituras + otra.escrituras,
    saltos: una.saltos + otra.saltos,
    lineas: una.lineas + otra.lineas,
    bytesUtiles: una.bytesUtiles + otra.bytesUtiles,
    bytesTraidos: una.bytesTraidos + otra.bytesTraidos,
  };
}

export const CUENTAS_A_CERO: Cuentas = {
  comparaciones: 0,
  fallos: 0,
  lecturas: 0,
  escrituras: 0,
  saltos: 0,
  lineas: 0,
  bytesUtiles: 0,
  bytesTraidos: 0,
};
