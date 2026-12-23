/** Lo que cuesta un AllReduce: rondas de mensajes, y en cada una un tiempo fijo y otro que depende de los bytes. */
import { escritor } from '#dominio/texto/numeros.ts';

/** Las tres maneras de sumar un vector que está en todas las tarjetas. */
export type Manera = 'anillo' | 'arbol' | 'todas-a-la-0';
export type Cuantas = 2 | 4 | 8;

export interface Reparto {
  readonly manera: Manera;
  readonly tarjetas: Cuantas;
}

export interface Conexion {
  /** Lo que cuesta un mensaje aunque vaya vacío, en microsegundos. */
  readonly latencia: number;
  /** Miles de millones de bytes por segundo, en un sentido. */
  readonly caudal: number;
}

/** Rondas de mensajes, una detrás de otra, hasta que todas tienen la suma. */
export function rondasDe({ manera, tarjetas }: Reparto): number {
  return 2 * (manera === 'arbol' ? Math.log2(tarjetas) : tarjetas - 1);
}

/** Lo que lleva cada mensaje: en el anillo, un trozo; si no, el vector entero. */
export const bytesPorMensaje = ({ manera, tarjetas }: Reparto, bytes: number): number =>
  manera === 'anillo' ? bytes / tarjetas : bytes;

/** El tiempo de unas cuantas rondas, partido en dos, en microsegundos. */
export interface Tiempo {
  readonly fijo: number;
  readonly pasar: number;
}

export const tiempoDe = (
  reparto: Reparto,
  { latencia, caudal }: Conexion,
  bytes: number,
  rondas = rondasDe(reparto),
): Tiempo => ({
  fijo: rondas * latencia,
  pasar: (rondas * bytesPorMensaje(reparto, bytes)) / caudal / 1000,
});

export const sumaDe = ({ fijo, pasar }: Tiempo): number => fijo + pasar;

/** Los bytes con los que el anillo y el árbol tardan lo mismo. Con más, gana el anillo; un 0 es que gana con todos. */
export function cruceDe(tarjetas: Cuantas, { latencia, caudal }: Conexion): number {
  const [anillo, arbol] = [rondasDe({ manera: 'anillo', tarjetas }), rondasDe({ manera: 'arbol', tarjetas })];
  return ((anillo - arbol) * latencia * caudal * 1000) / (arbol - anillo / tarjetas);
}

const tresCifras = escritor({ maximumSignificantDigits: 3 });
const TIEMPOS = [
  { micros: 1e6, nombre: 's' },
  { micros: 1e3, nombre: 'ms' },
] as const;
const TAMANOS = [
  { bytes: 1024 ** 3, nombre: 'GiB' },
  { bytes: 1024 ** 2, nombre: 'MiB' },
  { bytes: 1024, nombre: 'KiB' },
] as const;

/** «277 µs», «7,57 ms», «1,2 s». */
export function enTiempo(micros: number): string {
  // 999,6 µs se redondea a mil, y entonces ya se lee mejor en milisegundos.
  const unidad = TIEMPOS.find((una) => micros >= una.micros * 0.9995);
  return `${tresCifras(micros / (unidad?.micros ?? 1))} ${unidad?.nombre ?? 'µs'}`;
}

/** «512 bytes», «128 KiB», «1 GiB». */
export function enBytes(bytes: number): string {
  const unidad = TAMANOS.find((una) => bytes >= una.bytes);
  return `${tresCifras(bytes / (unidad?.bytes ?? 1))} ${unidad?.nombre ?? 'bytes'}`;
}
