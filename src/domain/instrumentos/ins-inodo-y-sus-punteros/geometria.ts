/**
 * El índice de un inodo de ext2: doce punteros directos, uno indirecto, uno doble y uno triple.
 * Todo son cuentas; no hace falta ningún disco para saber por dónde se llega a un trozo del archivo.
 */
import { PUNTEROS_DIRECTOS } from '../comun-discos/ext2.ts';

/** Con punteros de cuatro bytes. */
export const punterosPorBloque = (bytesPorBloque: number): number => bytesPorBloque / 4;

export type Nivel = 0 | 1 | 2 | 3;

export interface Ruta {
  /** Cuántos bloques de punteros hay que atravesar. */
  readonly nivel: Nivel;
  /** Qué puntero se sigue en cada parada. Con nivel 0, cuál de los doce del inodo. */
  readonly indices: readonly number[];
}

const NIVELES = [0, 1, 2, 3] as const;

const cuantosCaben = (nivel: Nivel, bytesPorBloque: number): number =>
  nivel === 0 ? PUNTEROS_DIRECTOS : punterosPorBloque(bytesPorBloque) ** nivel;

/** El primer trozo al que se llega por ese nivel. Los trozos se cuentan desde cero. */
export function primerTrozoDe(nivel: number, bytesPorBloque: number): number {
  return NIVELES.filter((anterior) => anterior < nivel).reduce<number>(
    (suma, anterior) => suma + cuantosCaben(anterior, bytesPorBloque),
    0,
  );
}

export function rutaDelTrozo(trozo: number, bytesPorBloque: number): Ruta | null {
  if (!Number.isInteger(trozo) || trozo < 0) return null;
  const porBloque = punterosPorBloque(bytesPorBloque);
  for (const nivel of NIVELES) {
    let resto = trozo - primerTrozoDe(nivel, bytesPorBloque);
    if (resto >= cuantosCaben(nivel, bytesPorBloque)) continue;
    const indices: number[] = [];
    for (let i = 0; i < nivel; i += 1) {
      indices.unshift(resto % porBloque);
      resto = Math.floor(resto / porBloque);
    }
    return { nivel, indices: nivel === 0 ? [resto] : indices };
  }
  return null;
}

export function trozoDe({ nivel, indices }: Ruta, bytesPorBloque: number): number {
  const porBloque = punterosPorBloque(bytesPorBloque);
  return (
    primerTrozoDe(nivel, bytesPorBloque) + indices.reduce((suma, indice) => suma * porBloque + indice, 0)
  );
}

export function mayorArchivo(bytesPorBloque: number): number {
  return primerTrozoDe(4, bytesPorBloque) * bytesPorBloque;
}

export interface Gasto {
  readonly datos: number;
  readonly punteros: number;
}

/** Los bloques que ocupa un archivo sin agujeros de ese tamaño. */
export function bloquesQueGasta(tamano: number, bytesPorBloque: number): Gasto {
  const porBloque = punterosPorBloque(bytesPorBloque);
  const datos = Math.ceil(tamano / bytesPorBloque);
  let punteros = 0;
  for (const nivel of [1, 2, 3] as const) {
    const quedan = datos - primerTrozoDe(nivel, bytesPorBloque);
    // De abajo arriba: los que señalan a los datos, los que señalan a esos, y así hasta el inodo.
    let porSenalar = Math.max(0, Math.min(quedan, cuantosCaben(nivel, bytesPorBloque)));
    for (let i = 0; i < nivel; i += 1) {
      porSenalar = Math.ceil(porSenalar / porBloque);
      punteros += porSenalar;
    }
  }
  return { datos, punteros };
}
