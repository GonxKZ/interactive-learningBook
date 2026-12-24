/** Cómo se reparte la lista entre los totales, y qué se puede leer en cada momento. */

export const MANERAS = ['en-orden', 'carriles', 'trozos', 'parejas'] as const;
export type Manera = (typeof MANERAS)[number];

/** En cuántas tandas se suma la lista, sea lo larga que sea. */
export const PASOS = 32;
const CARRILES = 16;
const TROZOS = 8;

/** Lo que se sabe después de cada tanda. */
export interface Punto {
  readonly sumados: number;
  readonly error: number;
}

export interface Estado {
  readonly manera: Manera;
  readonly cuantos: number;
  readonly sumados: number;
  /** El último número que ha dado el generador, un entero de 32 bits. */
  readonly semilla: number;
  /** Uno por carril o por trozo. Por parejas, el de la posición k reúne 2^k números, si le toca tener algo. */
  readonly totales: readonly number[];
  /** La suma sin redondear. Los números son múltiplos de 2^-24 y en un `double` cabe entera. */
  readonly exacta: number;
  readonly historia: readonly Punto[];
}

const cuantosTotales = (manera: Manera, cuantos: number): number =>
  ({ 'en-orden': 1, carriles: CARRILES, trozos: TROZOS, parejas: Math.log2(cuantos) + 1 })[manera];

export const empezar = (manera: Manera, cuantos: number): Estado => ({
  manera,
  cuantos,
  sumados: 0,
  semilla: 1,
  totales: Array.from({ length: cuantosTotales(manera, cuantos) }, () => 0),
  exacta: 0,
  historia: [{ sumados: 0, error: 0 }],
});

/** Por parejas, el total k tiene algo cuando la cifra k de los números sumados, en binario, es un 1. */
export const hayAlgoEn = ({ manera, sumados }: Estado, cual: number): boolean =>
  manera !== 'parejas' || Math.trunc(sumados / 2 ** cual) % 2 === 1;

/** Por parejas se suma como se cuenta en binario. Cada grupo se junta con otro igual, y el que sale sube. */
function porParejas(totales: Float32Array, i: number, numero: number): void {
  let suma = numero;
  let nivel = 0;
  for (let resto = i; resto & 1; resto >>>= 1) {
    suma = Math.fround((totales[nivel] ?? 0) + suma);
    nivel += 1;
  }
  totales[nivel] = suma;
}

export function sumarTanda(estado: Estado): Estado {
  const { manera, cuantos, sumados } = estado;
  const totales = Float32Array.from(estado.totales);
  const hasta = sumados + cuantos / PASOS;
  const carriles = manera === 'carriles' ? CARRILES : 1;
  const trozo = manera === 'trozos' ? Math.trunc((sumados * TROZOS) / cuantos) : 0;
  let { semilla, exacta } = estado;
  for (let i = sumados; i < hasta; i += 1) {
    semilla = (Math.imul(semilla, 1664525) + 1013904223) >>> 0;
    const numero = (semilla >>> 8) * 2 ** -24;
    exacta += numero;
    if (manera === 'parejas') porParejas(totales, i, numero);
    else {
      const cual = trozo + (i % carriles);
      // Al guardarlo en un `Float32Array` se redondea al `float` más cercano, como en la CPU.
      totales[cual] = (totales[cual] ?? 0) + numero;
    }
  }
  const ahora = { ...estado, sumados: hasta, semilla, exacta, totales: [...totales] };
  return { ...ahora, historia: [...estado.historia, { sumados: hasta, error: errorDe(ahora) }] };
}

/** Lo que sale al juntar ahora los totales. */
export function resultadoDe(estado: Estado): number {
  const { manera, totales } = estado;
  const juntar = (suma: number, total: number): number => Math.fround(suma + total);
  if (manera !== 'parejas') return totales.reduce(juntar, 0);
  return totales.filter((_, cual) => hayAlgoEn(estado, cual)).reduce(juntar, 0);
}

export const errorDe = (estado: Estado): number => resultadoDe(estado) - estado.exacta;

/** Por cuántas sumas pasa, como mucho, un número antes de estar en el resultado. */
export function sumasDelMasHondo({ manera, cuantos, sumados, totales }: Estado): number {
  if (sumados === 0) return 0;
  // Un grupo de 2^k ha costado k sumas a cada uno de los suyos, y juntar los grupos nunca pide más que doblar la lista.
  if (manera === 'parejas') return Math.ceil(Math.log2(sumados));
  if (manera === 'trozos') return Math.min(sumados, cuantos / TROZOS) + TROZOS;
  return Math.ceil(sumados / totales.length) + totales.length;
}

/** La cota γ del error, o `null` si son tantas sumas que ya no promete nada. */
export function cotaDe(estado: Estado): number | null {
  const parte = sumasDelMasHondo(estado) * 2 ** -24;
  return parte < 1 ? (parte / (1 - parte)) * estado.exacta : null;
}

/** Los 32 bits de un `float`, como los escriben los programas del capítulo. */
export function enHexadecimal(valor: number): string {
  const vista = new DataView(new ArrayBuffer(4));
  vista.setFloat32(0, valor);
  return vista.getUint32(0).toString(16).padStart(8, '0');
}
