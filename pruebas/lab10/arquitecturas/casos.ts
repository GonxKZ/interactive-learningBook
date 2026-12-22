/**
 * Los casos del contraste y lo que dice de ellos el motor, escrito igual que lo que se saca de la traza
 * de lackey. Lo usan el programa que graba y la prueba que compara.
 */
import { crearAzar, elegir, tirarEntero } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';
import { ladoDeCaja, volcarCanonico } from '#dominio/particulas/modelo.ts';
import { sha256Ascii } from '#dominio/particulas/sha256.ts';
import { disponer, PROGRAMAS } from '#dominio/laboratorios/lab10/arquitecturas/disposicion.ts';
import type {
  Disposicion,
  IdPrograma,
  Mundo,
} from '#dominio/laboratorios/lab10/arquitecturas/disposicion.ts';
import { empujar, ordenDePartida } from '#dominio/laboratorios/lab10/arquitecturas/empujones.ts';
import { cargar, moverFotograma, particulasDe } from '#dominio/laboratorios/lab10/arquitecturas/programas.ts';
import type { AccesoDePrograma } from '#dominio/laboratorios/lab10/arquitecturas/programas.ts';

/** Con qué opciones se compila: cada variante es un ejecutable. */
export interface Variante {
  readonly conBrasa: boolean;
  readonly bytesFrios: number;
}

export const VARIANTES: readonly Variante[] = [
  { conBrasa: false, bytesFrios: 0 },
  { conBrasa: true, bytesFrios: 0 },
  { conBrasa: false, bytesFrios: 8 },
  { conBrasa: true, bytesFrios: 32 },
];

export interface Caso {
  readonly programa: IdPrograma;
  readonly cuantas: number;
  readonly fotogramas: number;
  readonly semilla: number;
  readonly barajados: boolean;
  /** Todas de la primera clase: es la caja del modelo. */
  readonly soloChispas: boolean;
}

/** Lo que el motor necesita saber de un caso. Solo hay cajas de chispas en los programas sin brasa. */
export const mundoDe = ({ conBrasa, bytesFrios }: Variante, caso: Caso): Mundo => ({
  cuantas: caso.cuantas,
  semilla: caso.semilla,
  barajados: caso.barajados,
  bytesFrios,
  clases: conBrasa ? 4 : caso.soloChispas ? 1 : 3,
});

/** Casos al azar para una variante, siempre los mismos. */
export function sortearCasos(variante: number, cuantos: number): readonly Caso[] {
  let azar: Azar = crearAzar(20_261_221 + variante);
  const entre = (minimo: number, maximo: number): number => {
    const tirada = tirarEntero(azar, minimo, maximo);
    azar = tirada.azar;
    return tirada.valor;
  };
  return Array.from({ length: cuantos }, () => {
    const tirada = elegir(azar, PROGRAMAS);
    azar = tirada.azar;
    return {
      programa: tirada.valor,
      cuantas: entre(1, 48),
      fotogramas: entre(1, 4),
      semilla: entre(0, 2 ** 31 - 1),
      barajados: entre(0, 1) === 1,
      soloChispas: entre(0, 3) === 0,
    };
  });
}

export const escribirAcceso = (tipo: 'lectura' | 'escritura', direccion: number, bytes: number): string =>
  `${tipo === 'lectura' ? 'L' : 'S'}${direccion.toString(16)}:${bytes}`;

const enOrden = (accesos: readonly AccesoDePrograma[]): string =>
  accesos.map(({ tipo, direccion, bytes }) => escribirAcceso(tipo, direccion, bytes)).join(' ');

/** Qué bytes se tocan en cada línea de caché, en hexadecimal: un bit por byte. */
export function bytesPorLinea(accesos: readonly { direccion: number; bytes: number }[]): string {
  const lineas = new Map<number, bigint>();
  for (const { direccion, bytes } of accesos) {
    for (let byte = direccion; byte < direccion + bytes; byte += 1) {
      const linea = Math.floor(byte / 64);
      lineas.set(linea, (lineas.get(linea) ?? 0n) | (1n << BigInt(byte % 64)));
    }
  }
  return [...lineas]
    .sort(([a], [b]) => a - b)
    .map(([linea, mascara]) => `${linea.toString(16)}:${mascara.toString(16)}`)
    .join(' ');
}

export interface LoQuePasa {
  /** SHA-256 del volcado canónico al terminar. */
  readonly huella: string;
  readonly accesos: number;
  /** SHA-256 de la lista de accesos de cada fotograma, en orden, compilando sin optimizar. */
  readonly secuencia: string;
  /** SHA-256 de los bytes que se tocan en cada línea y fotograma, compilando con -O2. */
  readonly lineas: string;
}

/** Un caso en una línea de `resultados.json`: los 16 primeros caracteres de cada huella bastan. */
export const escribirResultado = ({ huella, accesos, secuencia, lineas }: LoQuePasa): string =>
  [huella.slice(0, 16), accesos, secuencia.slice(0, 16), lineas.slice(0, 16)].join(' ');

export const resumir = (fotogramas: readonly string[]): string => sha256Ascii(`${fotogramas.join('\n')}\n`);

/** Lo que el motor dice que pasa en un caso. */
export function simular(variante: Variante, caso: Caso): LoQuePasa {
  const mundo = mundoDe(variante, caso);
  const disposicion: Disposicion = disponer(caso.programa, mundo);
  let memoria = cargar(disposicion, mundo);
  let orden = ordenDePartida(caso.cuantas);
  let accesos = 0;
  const secuencias: string[] = [];
  const lineas: string[] = [];
  for (let k = 0; k < caso.fotogramas; k += 1) {
    const empujado = empujar(disposicion, memoria, orden);
    orden = empujado.orden;
    const tras = moverFotograma(disposicion, empujado.memoria, ladoDeCaja(caso.cuantas));
    memoria = tras.memoria;
    accesos += tras.accesos.length;
    secuencias.push(enOrden(tras.accesos));
    lineas.push(bytesPorLinea(tras.accesos));
  }
  return {
    huella: sha256Ascii(volcarCanonico(particulasDe(disposicion, memoria))),
    accesos,
    secuencia: resumir(secuencias),
    lineas: resumir(lineas),
  };
}
