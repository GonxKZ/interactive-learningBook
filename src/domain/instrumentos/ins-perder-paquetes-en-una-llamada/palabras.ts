/** Cómo se nombran los paquetes, las horas y las máquinas dentro de una frase. */
import type { Clase } from './estado.ts';

const NOMBRES: Readonly<Record<Clase, string>> = {
  llamada: 'la llamada',
  resultado: 'el resultado',
  acuse: 'el acuse',
  sondeo: 'el sondeo',
  rechazo: 'el rechazo',
};
/** «la llamada 1·2». */
export const elPaquete = (clase: Clase, cual: string): string => `${NOMBRES[clase]} ${cual}`;
export const conMayuscula = (texto: string): string => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`;

/** «1006» y «300 157», con espacios finos que no se parten. */
export const enCifras = (numero: number): string =>
  numero < 10_000 ? String(numero) : String(numero).replaceAll(/\B(?=(\d{3})+$)/g, '\u202f');
export const milisegundos = (cuantos: number): string => `${enCifras(cuantos)} ms`;

const conComa = (numero: number): string => numero.toFixed(1).replace('.', ',');
/** Lo que dura una espera, en lo que mejor se entienda: «8 ms», «16,4 s», «4,4 minutos». */
export function espera(ms: number): string {
  if (ms < 1000) return `${ms} ms`;
  return ms < 60_000 ? `${conComa(ms / 1000)} s` : `${conComa(ms / 60_000)} minutos`;
}

export const cuantos = (cuenta: number, uno: string, varios: string): string =>
  `${cuenta} ${cuenta === 1 ? uno : varios}`;
