/**
 * Por dónde va una ilustración, en un solo número.
 *
 * 0 es la página impresa. 1, el dibujo levantado y entero. De ahí en adelante, cada unidad saca una pieza y se para
 * a presentarla. Todo lo que se ve sale de este número, así que interrumpir, rebobinar, arrastrar el mando o grabar
 * un vídeo son la misma cosa: ponerle otro valor.
 */
import { alLevantar, DURACION_AL_LEVANTAR } from './levantamiento.ts';
import type { Mandos } from './levantamiento.ts';

export interface MandosDeLamina extends Mandos {
  readonly despiece: number;
}

export function mandosEn(avance: number, cuantas: number): MandosDeLamina {
  const { levanta, materia } = alLevantar(Math.min(1, Math.max(0, avance)) * DURACION_AL_LEVANTAR);
  return { levanta, materia, despiece: cuantas === 0 ? 0 : Math.min(1, Math.max(0, (avance - 1) / cuantas)) };
}

/** La pieza de la que se habla, por su puesto en el despiece. −1 mientras se habla del objeto entero. */
export function piezaPresentada(avance: number, cuantas: number): number {
  return Math.min(cuantas - 1, Math.floor(avance - 1 + 0.5) - 1);
}

export const paradaCercana = (avance: number, cuantas: number): number =>
  Math.min(cuantas + 1, Math.max(0, Math.round(avance)));

export interface Marcha {
  readonly avance: number;
  /** Paradas por milisegundo. */
  readonly velocidad: number;
}

/** De una parada a la siguiente. */
const POR_PARADA = 1 / 900;
/** Con mucho camino por delante se va más deprisa, y se llega a la última parada con la marcha de siempre. */
const PRISA = 1.6;
/** Lo que tarda la velocidad en cambiar: evita el tirón de quien cambia de idea a mitad de camino. */
const INERCIA = 70;

/** Un paso de `ms` milisegundos hacia `destino`. Cada pieza ya sale y llega con suavidad, así que aquí la marcha es constante. */
export function acercar({ avance, velocidad }: Marcha, destino: number, ms: number): Marcha {
  const falta = destino - avance;
  const deCrucero = POR_PARADA * Math.max(1, Math.abs(falta) * PRISA) * Math.sign(falta);
  const nueva = velocidad + (deCrucero - velocidad) * (1 - Math.exp(-ms / INERCIA));
  const paso = nueva * ms;
  const llega = Math.sign(paso) === Math.sign(falta) && Math.abs(paso) >= Math.abs(falta);
  return llega || falta === 0
    ? { avance: destino, velocidad: 0 }
    : { avance: avance + paso, velocidad: nueva };
}
