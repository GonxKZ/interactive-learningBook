/** Tablas de verdad: qué sale de un circuito para cada combinación de entradas. */
import { asentar, bitDe, sinTension, tensionDe, type Averias, type Bit } from './conduccion.ts';
import { aplanar, type Cajon, type Tablero } from './red.ts';

export interface Fila {
  readonly entradas: Readonly<Record<string, Bit>>;
  /** En el orden de las salidas del tablero. `null` si lo que hay no se puede leer como un bit. */
  readonly salidas: readonly (Bit | null)[];
}

export const filasDe = (entradas: number): number => 2 ** entradas;

/** La fila `numero` de la tabla: el número en binario, con la primera entrada como cifra que más pesa. */
export function entradasDeFila(nombres: readonly string[], numero: number): Readonly<Record<string, Bit>> {
  return Object.fromEntries(nombres.map((nombre, i) => [nombre, bitEn(numero, nombres.length - 1 - i)]));
}

const bitEn = (numero: number, cifra: number): Bit => (Math.floor(numero / 2 ** cifra) % 2 === 1 ? 1 : 0);

/** Las `n` primeras cifras de un entero, repartidas entre `a0`, `a1`…, con la 0 como la que menos pesa. */
export function deEntero(letra: string, n: number, valor: number): Readonly<Record<string, Bit>> {
  return Object.fromEntries(Array.from({ length: n }, (_, i) => [`${letra}${i}`, bitEn(valor, i)]));
}

/** El entero que forman `s0`, `s1`…, o `NaN` si falta alguna cifra. */
export function aEntero(letra: string, n: number, bits: Readonly<Record<string, Bit | null>>): number {
  return Array.from({ length: n }, (_, i) => (bits[`${letra}${i}`] ?? Number.NaN) * 2 ** i).reduce(
    (suma, peso) => suma + peso,
    0,
  );
}

/** Pasos de sobra para que se asiente cualquier circuito pequeño que vaya a asentarse. */
const PASOS_DE_SOBRA = 200;

/**
 * La tabla de verdad de un tablero, medida en sus interruptores: cada fila se pone en las entradas, se
 * deja asentar el circuito y se lee la salida. Las filas van seguidas, como en el laboratorio, así que
 * una salida al aire enseña lo que quedó de la anterior y no se da por buena.
 */
export function tablaDe(tablero: Tablero, cajon: Cajon, averias: Averias = {}): readonly Fila[] {
  const red = aplanar(tablero, cajon);
  return Array.from({ length: filasDe(tablero.entradas.length) }, (_, numero) => {
    const entradas = entradasDeFila(tablero.entradas, numero);
    const tensiones = Object.fromEntries(
      Object.entries(entradas).map(([nombre, bit]) => [nombre, tensionDe(bit)]),
    );
    const { lecturas, estable } = asentar(
      red,
      tensiones,
      sinTension(red, tensiones),
      PASOS_DE_SOBRA,
      averias,
    );
    return {
      entradas,
      salidas: tablero.salidas.map((salida) => {
        const lectura = lecturas[red.nodoDe[salida] ?? salida];
        return estable && lectura?.estado === 'alimentado' ? bitDe(lectura) : null;
      }),
    };
  });
}

export const transistoresDe = (tablero: Tablero, cajon: Cajon): number =>
  aplanar(tablero, cajon).interruptores.length;
