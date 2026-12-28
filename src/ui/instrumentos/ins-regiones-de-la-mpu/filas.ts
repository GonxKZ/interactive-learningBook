/**
 * La SRAM en filas de 96 bytes, las mismas que tiene la pantalla: así la pantalla se ve dentro de la memoria como lo que
 * es. Las direcciones crecen hacia la derecha y hacia arriba, y la pila, que crece hacia abajo, baja también en la hoja.
 */
import {
  BYTES_DE_SRAM,
  COLUMNAS,
  FIN_DE_SRAM,
  principioDeLosPuntos,
  SRAM,
} from '#dominio/instrumentos/ins-regiones-de-la-mpu/programa.ts';
import type { Tramo } from '#dominio/instrumentos/ins-regiones-de-la-mpu/programa.ts';

export interface Filas {
  /** La dirección en la que empieza la fila de más abajo. */
  readonly origen: number;
  readonly cuantas: number;
}

/** Las que hacen falta para toda la SRAM y para la pantalla, que puede empezar por debajo. */
export function filasDe(pila: number): Filas {
  const puntos = principioDeLosPuntos(pila);
  const masBajo = Math.min(SRAM, puntos);
  const origen = puntos - Math.ceil((puntos - masBajo) / COLUMNAS) * COLUMNAS;
  return { origen, cuantas: Math.ceil((FIN_DE_SRAM - origen) / COLUMNAS) };
}

/** La fila se cuenta desde arriba, que es como se dibuja. */
export function sitioDe({ origen, cuantas }: Filas, direccion: number) {
  const lugar = direccion - origen;
  return { fila: cuantas - 1 - Math.floor(lugar / COLUMNAS), columna: lugar % COLUMNAS };
}

const rectangulo = (fila: number, empieza: number, acaba: number): string =>
  `M${empieza} ${fila + 1}H${acaba}V${fila}H${empieza}Z`;

/** El borde de un trozo de memoria seguido, que puede empezar y acabar a media fila. */
export function contorno(filas: Filas, { desde, cuantos }: Tramo): string {
  const { fila: abajo, columna: empieza } = sitioDe(filas, desde);
  const { fila: arriba, columna: ultima } = sitioDe(filas, desde + cuantos - 1);
  const acaba = ultima + 1;
  if (abajo === arriba) return rectangulo(abajo, empieza, acaba);
  // Si pasa de fila sin llegar a ponerse encima de sí mismo, son dos. Con uno solo, el borde iría y volvería entre ellos.
  if (abajo === arriba + 1 && acaba <= empieza) {
    return rectangulo(abajo, empieza, COLUMNAS) + rectangulo(arriba, 0, acaba);
  }
  return `M${empieza} ${abajo + 1}H${COLUMNAS}V${arriba + 1}H${acaba}V${arriba}H0V${abajo}H${empieza}Z`;
}

const DIRECCIONES: readonly number[] = Array.from({ length: BYTES_DE_SRAM }, (_, lugar) => SRAM + lugar);

/** Un rectángulo por cada racha de bytes seguidos que cumplen algo y están en la misma fila. */
export function rachas(filas: Filas, cumple: (direccion: number) => boolean): string {
  const trozos: string[] = [];
  let empieza: number | null = null;
  for (const direccion of [...DIRECCIONES, FIN_DE_SRAM]) {
    const sirve = direccion < FIN_DE_SRAM && cumple(direccion);
    const estrena = (direccion - filas.origen) % COLUMNAS === 0;
    if (empieza !== null && (!sirve || estrena)) {
      const { fila, columna } = sitioDe(filas, empieza);
      const ancho = direccion - empieza;
      trozos.push(`M${columna} ${fila}h${ancho}v1h-${ancho}z`);
      empieza = null;
    }
    if (sirve) empieza ??= direccion;
  }
  return trozos.join('');
}

const byteEn = (sram: string, direccion: number): string => {
  const lugar = 2 * (direccion - SRAM);
  return sram.slice(lugar, lugar + 2);
};

/** Los bytes de los que se sabe cuánto valen. En los demás hay lo que hubiera al encender. */
export const conocidos = (filas: Filas, sram: string): string =>
  rachas(filas, (direccion) => byteEn(sram, direccion) !== '··');

/** Los que se saben y no son cero: en la pantalla, los puntos encendidos. */
export const escritos = (filas: Filas, sram: string): string =>
  rachas(filas, (direccion) => !/^(?:··|00)$/u.test(byteEn(sram, direccion)));
