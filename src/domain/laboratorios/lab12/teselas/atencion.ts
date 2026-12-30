/**
 * Las cuentas de la atención con números de verdad. Para cada consulta se calcula cuánto se parece a cada clave,
 * se pasan los parecidos por la softmax y con ellos se hace la media de los valores.
 *
 * La softmax divide cada exponencial entre la suma de todas, y antes les resta el mayor parecido para que no se
 * salgan de rango. Parece que hay que tener la fila entera delante. No hace falta: si llega un parecido mayor que
 * el mayor de antes, basta con multiplicar lo que se llevaba sumado por `e^(antes - ahora)`.
 */
import { crearAzar, tirarReal } from '#dominio/azar/azar.ts';
import { buclesDe, recorrer } from './programa.ts';
import type { Atencion, Letras } from './programa.ts';

export type Filas = readonly (readonly number[])[];

export interface Entradas {
  readonly Q: Filas;
  readonly K: Filas;
  readonly V: Filas;
}

const SEMILLA = 12;

/** Las tres matrices de entrada: números entre -1 y 1, siempre los mismos. */
export function entradasDe({ posiciones, ancho }: Atencion): Entradas {
  let azar = crearAzar(SEMILLA);
  const una = (): Filas =>
    Array.from({ length: posiciones }, () =>
      Array.from({ length: ancho }, () => {
        const tirada = tirarReal(azar);
        azar = tirada.azar;
        return 2 * tirada.valor - 1;
      }),
    );
  return { Q: una(), K: una(), V: una() };
}

const punto = (a: readonly number[], b: readonly number[]): number =>
  a.reduce((total, uno, c) => total + uno * (b[c] ?? 0), 0);

/** Lo que se lleva de una consulta. */
export interface Resumen {
  /** El mayor parecido hasta ahora, o -Infinity si aún no ha llegado ninguno. */
  readonly mayor: number;
  /** La suma de las exponenciales, con ese mayor ya restado. */
  readonly suma: number;
  /** La suma de los valores, cada uno por su exponencial. */
  readonly salida: readonly number[];
}

/** Añade un parecido al resumen de su consulta. */
export function conUnoMas(antes: Resumen, parecido: number, valor: readonly number[]): Resumen {
  const mayor = Math.max(antes.mayor, parecido);
  const encoge = Math.exp(antes.mayor - mayor);
  const peso = Math.exp(parecido - mayor);
  return {
    mayor,
    suma: antes.suma * encoge + peso,
    salida: valor.map((uno, c) => (antes.salida[c] ?? 0) * encoge + peso * uno),
  };
}

const SIN_NADA: Resumen = { mayor: Number.NEGATIVE_INFINITY, suma: 0, salida: [] };

export interface Pareja {
  readonly letras: Letras;
  readonly parecido: number;
  readonly antes: Resumen;
  readonly despues: Resumen;
}

/** Los resúmenes de todas las consultas después de unas vueltas sin guardar parecidos, y la última pareja. */
export function sobreLaMarcha(
  programa: Atencion,
  hechas: number,
): { readonly resumenes: readonly Resumen[]; readonly ultima: Pareja | null } {
  const { Q, K, V } = entradasDe(programa);
  const resumenes: Resumen[] = Q.map(() => SIN_NADA);
  let ultima: Pareja | null = null;
  recorrer(buclesDe({ ...programa, manera: 'sin-guardar' }), 0, hechas, (letras) => {
    const [consulta, clave, valor] = [Q[letras.i] ?? [], K[letras.j] ?? [], V[letras.j] ?? []];
    const antes = resumenes[letras.i] ?? SIN_NADA;
    const parecido = punto(consulta, clave);
    const despues = conUnoMas(antes, parecido, valor);
    resumenes[letras.i] = despues;
    ultima = { letras: { ...letras }, parecido, antes, despues };
  });
  return { resumenes, ultima };
}

/** La salida de la atención que no guarda los parecidos. */
export const salidaSinGuardar = (programa: Atencion): Filas =>
  sobreLaMarcha(programa, programa.posiciones ** 2).resumenes.map(({ suma, salida }) =>
    salida.map((uno) => uno / suma),
  );

/** La salida guardando la matriz entera: primero todos los parecidos, luego la softmax y luego la media. */
export function salidaGuardada(programa: Atencion): Filas {
  const { Q, K, V } = entradasDe(programa);
  const parecidos = Q.map((consulta) => K.map((clave) => punto(consulta, clave)));
  return parecidos.map((fila) => {
    const mayor = Math.max(...fila);
    const pesos = fila.map((parecido) => Math.exp(parecido - mayor));
    const suma = pesos.reduce((total, uno) => total + uno, 0);
    return Array.from(
      { length: programa.ancho },
      (_, c) => pesos.reduce((total, peso, j) => total + peso * (V[j]?.[c] ?? 0), 0) / suma,
    );
  });
}

/** La mayor diferencia entre las dos salidas. */
export function diferencia(programa: Atencion): number {
  const guardada = salidaGuardada(programa);
  return Math.max(
    ...salidaSinGuardar(programa).flatMap((fila, i) =>
      fila.map((uno, c) => Math.abs(uno - (guardada[i]?.[c] ?? Number.NaN))),
    ),
  );
}
