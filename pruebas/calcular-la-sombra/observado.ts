/** Lo que contestó AddressSanitizer al sondeo, guardado para no tener que volver a preguntárselo. */
import { readFileSync } from 'node:fs';

export const ARCHIVO = new URL('observado.txt', import.meta.url);

/** La sombra de dos bloques seguidos, desde 16 bytes antes del primero, y otra vez con el primero liberado. */
export interface SombraObservada {
  readonly bytes: number;
  readonly distancia: number;
  readonly vivo: readonly number[];
  readonly liberado: readonly number[];
}

/** Un acceso por cada posición, desde 16 bytes antes del bloque: `X` si hubo aviso y `.` si no. */
export interface AccesosObservados {
  readonly bytes: number;
  readonly tamano: number;
  readonly avisos: string;
}

const octetos = (texto = ''): readonly number[] =>
  (texto.match(/../gu) ?? []).map((cifras) => Number.parseInt(cifras, 16));

const lineas = (clase: string): readonly (readonly string[])[] =>
  readFileSync(ARCHIVO, 'utf8')
    .split('\n')
    .map((linea) => linea.split(' '))
    .filter(([primera]) => primera === clase)
    .map(([, ...campos]) => campos);

export const sombras = (): readonly SombraObservada[] =>
  lineas('sombra').map(([bytes, distancia, , vivo, liberado]) => ({
    bytes: Number(bytes),
    distancia: Number(distancia),
    vivo: octetos(vivo),
    liberado: octetos(liberado),
  }));

export const accesos = (): readonly AccesosObservados[] =>
  lineas('accesos').map(([bytes, tamano, avisos = '']) => ({
    bytes: Number(bytes),
    tamano: Number(tamano),
    avisos,
  }));
