/**
 * Lo que tarda cada máquina en calcular senos, en nanosegundos, según los números que haya y cuántos senos se calculen de
 * cada uno. Todo sale de los tiempos medidos en el capítulo con 64 millones de números.
 */
const MEDIDOS = 64e6;
const deMilisegundos = (ms: number): number => (ms * 1e6) / MEDIDOS;

export const HILOS = [1, 8] as const;
export type Hilos = (typeof HILOS)[number];

/** Un hilo calcula un seno de cada número en 63 ms. Con ocho manda la memoria, que da y recoge los números en 16. */
const UN_SENO_EN_LA_CPU = deMilisegundos(63);
const LEER_Y_ESCRIBIR_EN_LA_CPU = deMilisegundos(16);

/** Con cien senos por número el kernel tarda 119,3 ms. Con uno manda la memoria, y son 2,3. */
const UN_SENO_EN_LA_GPU = deMilisegundos(119.3 / 100);
const LEER_Y_ESCRIBIR_EN_LA_GPU = deMilisegundos(2.3);
/** De 2,3 ms a 47,5 con las dos copias. */
const VIAJE_POR_NUMERO = deMilisegundos(47.5 - 2.3);
/** Lanzar algo que no hace nada, y llevar y traer un solo número. */
export const LANZAR = 5500;
export const VIAJE = 20_000;

export interface Trabajo {
  /** Cuántos senos se calculan de cada número. */
  readonly senos: number;
  readonly hilos: Hilos;
  /** Si los números hay que llevarlos a la GPU y traer los resultados. */
  readonly viajan: boolean;
}

interface Recta {
  /** Lo que se paga una vez, haya los números que haya. */
  readonly fijo: number;
  readonly porNumero: number;
}

export const enLaCpu = ({ senos, hilos }: Trabajo): Recta => ({
  fijo: 0,
  porNumero: Math.max(LEER_Y_ESCRIBIR_EN_LA_CPU, (UN_SENO_EN_LA_CPU * senos) / hilos),
});

export const enLaGpu = ({ senos, viajan }: Trabajo): Recta => ({
  fijo: LANZAR + (viajan ? VIAJE : 0),
  porNumero: Math.max(LEER_Y_ESCRIBIR_EN_LA_GPU, UN_SENO_EN_LA_GPU * senos) + (viajan ? VIAJE_POR_NUMERO : 0),
});

/** En qué se le va el tiempo a la GPU: en llegar, en llevar y traer los números, y en calcular. */
export function reparto(
  trabajo: Trabajo,
  numeros: number,
): Readonly<Record<'llegar' | 'viajar' | 'calcular', number>> {
  const { fijo, porNumero } = enLaGpu(trabajo);
  const viajar = trabajo.viajan ? VIAJE_POR_NUMERO * numeros : 0;
  return { llegar: fijo, viajar, calcular: porNumero * numeros - viajar };
}

export const tarda = ({ fijo, porNumero }: Recta, numeros: number): number => fijo + porNumero * numeros;

/** Desde cuántos números acaba antes la GPU, o `null` si con más números solo pierde más. */
export function corte(trabajo: Trabajo): number | null {
  const [cpu, gpu] = [enLaCpu(trabajo), enLaGpu(trabajo)];
  return gpu.porNumero < cpu.porNumero ? (gpu.fijo - cpu.fijo) / (cpu.porNumero - gpu.porNumero) : null;
}
