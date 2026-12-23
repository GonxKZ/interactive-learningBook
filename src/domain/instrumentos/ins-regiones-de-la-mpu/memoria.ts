/** La SRAM como un texto con dos cifras hexadecimales por byte, y lo que el programa guarda en ella. */
import type { Estado, Sitios } from './estado.ts';
import {
  BYTES_DE_PARTICULA,
  BYTES_DE_SRAM,
  casillaInicial,
  PARTICULAS,
  sentidoInicial,
  SRAM,
} from './programa.ts';

const PALABRA = 4;
const NO_SE_SABE = '··';

/** Al encender el chip hay ruido en todas partes. */
export const CON_RUIDO = NO_SE_SABE.repeat(BYTES_DE_SRAM);

export const cerosDe = (cuantos: number): string => '00'.repeat(cuantos);

/** Una palabra tal como queda en la memoria, primero el byte menos significativo. */
export const palabraEscrita = (valor: number): string =>
  [0, 8, 16, 24].map((peso) => ((valor >>> peso) % 256).toString(16).padStart(2, '0')).join('');

export const TODAS: readonly number[] = Array.from({ length: PARTICULAS }, (_, numero) => numero);

/** Las 256 partículas como las deja `main`. */
export const CAJA_LLENA = TODAS.map(
  (numero) => palabraEscrita(casillaInicial(numero)) + palabraEscrita(sentidoInicial(numero)),
).join('');

const sitio = (direccion: number): number => (direccion - SRAM) * 2;

/** Lo que hay en unos bytes seguidos, sin interpretarlo. */
export const leer = (sram: string, desde: number, cuantos: number): string =>
  sram.slice(sitio(desde), sitio(desde + cuantos));

/** Cambia los bytes que empiezan en una dirección. */
export const escribir = (sram: string, desde: number, bytes: string): string =>
  sram.slice(0, sitio(desde)) + bytes + sram.slice(sitio(desde) + bytes.length);

export const seConoce = (bytes: string): boolean => !bytes.includes('·');

/** La palabra que empieza en una dirección, sin signo; `null` si no se conocen sus cuatro bytes. */
export function palabraEn(sram: string, direccion: number): number | null {
  const bytes = leer(sram, direccion, PALABRA);
  if (!seConoce(bytes)) return null;
  return Number.parseInt(bytes.slice(6, 8) + bytes.slice(4, 6) + bytes.slice(2, 4) + bytes.slice(0, 2), 16);
}

export interface Particula {
  readonly casilla: number;
  readonly sentido: number;
}

const conSigno = (palabra: number): number => palabra | 0;

/** Una partícula de la caja; `null` si aún no se ha llenado. */
export function particulaDe(sram: string, { caja }: Sitios, numero: number): Particula | null {
  const casilla = palabraEn(sram, caja + numero * BYTES_DE_PARTICULA);
  const sentido = palabraEn(sram, caja + numero * BYTES_DE_PARTICULA + PALABRA);
  if (casilla === null || sentido === null) return null;
  return { casilla: conSigno(casilla), sentido: conSigno(sentido) };
}

type ConLaCaja = Pick<Estado, 'configuracion' | 'sram'>;

/** Los bytes de unas partículas seguidas, como están y como los dejó `main`. */
const bytesDe = ({ configuracion, sram }: ConLaCaja, desde: number, cuantas: number) => ({
  ahora: leer(sram, configuracion.caja + desde * BYTES_DE_PARTICULA, cuantas * BYTES_DE_PARTICULA),
  puestos: CAJA_LLENA.slice(2 * desde * BYTES_DE_PARTICULA, 2 * (desde + cuantas) * BYTES_DE_PARTICULA),
});

const elegir = (
  estado: ConLaCaja,
  numeros: readonly number[],
  cumple: (ahora: string, puestos: string) => boolean,
): readonly number[] =>
  numeros.filter((numero) => {
    const { ahora, puestos } = bytesDe(estado, numero, 1);
    return cumple(ahora, puestos);
  });

/** De unas partículas seguidas, las que ya no son las que puso `main`. */
export function estropeadas(estado: ConLaCaja, numeros: readonly number[] = TODAS): readonly number[] {
  const { ahora, puestos } = bytesDe(estado, numeros[0] ?? 0, numeros.length);
  return ahora === puestos
    ? []
    : elegir(estado, numeros, (suyos, deMain) => seConoce(suyos) && suyos !== deMain);
}

/** De unas partículas seguidas, cuántas tienen ya algo que no es el ruido del principio. */
export function cuantasLlenas(estado: ConLaCaja, numeros: readonly number[] = TODAS): number {
  if (seConoce(bytesDe(estado, numeros[0] ?? 0, numeros.length).ahora)) return numeros.length;
  return elegir(estado, numeros, seConoce).length;
}
