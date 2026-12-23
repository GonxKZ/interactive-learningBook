/**
 * Los patrones que mide el contraste de los bancos, siempre los mismos: todos los pasos de 0 a 64, todas
 * las columnas de una matriz con 0 a 4 columnas de relleno y con las filas barajadas, los bits al revés de 5 a 10 bits, miles de
 * patrones al azar con semilla fija y unas cuantas cargas de 8 y 16 bytes.
 *
 * Los usan el programa que mide y la prueba que compara, así que `medido.json` guarda solo los ciclos.
 */
import { createHash } from 'node:crypto';
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';
import { palabrasDe } from '#dominio/laboratorios/lab12/comun/patrones.ts';

export const SEMILLA = 2026;

/** Patrones al azar que se miden si no se pide otra cosa. */
export const AL_AZAR = 3000;

export interface Caso {
  readonly grupo: 'paso' | 'columna' | 'columna-barajada' | 'bits-al-reves' | 'azar' | 'ancha';
  readonly bytes: 4 | 8 | 16;
  /** El elemento que carga cada carril; con 4 bytes, la palabra. */
  readonly elementos: readonly number[];
}

function casosAlAzar(cuantos: number): Caso[] {
  let azar: Azar = crearAzar(SEMILLA);
  const tirar = (minimo: number, maximo: number): number => {
    const tirada = tirarEntero(azar, minimo, maximo);
    azar = tirada.azar;
    return tirada.valor;
  };
  const carriles = Array.from({ length: 32 }, (_, carril) => carril);
  const familias: readonly (() => number[])[] = [
    // Cada carril, una palabra cualquiera de un rango.
    () => {
      const rango = [32, 64, 128, 256, 512, 2048][tirar(0, 5)] ?? 2048;
      return carriles.map(() => tirar(0, rango - 1));
    },
    // Pocas palabras distintas repartidas entre los carriles.
    () => {
      const palabras = Array.from({ length: tirar(1, 4) }, () => tirar(0, 2047));
      return carriles.map(() => palabras[tirar(0, palabras.length - 1)] ?? 0);
    },
    // Carriles por parejas vecinas que piden la misma palabra.
    () => {
      const palabras = carriles.map(() => tirar(0, 511));
      return carriles.map((carril) => palabras[carril & ~1] ?? 0);
    },
    // Unos cuantos carriles que se agolpan en el mismo banco.
    () => {
      const banco = tirar(0, 31);
      return carriles.map(() => (tirar(0, 2) === 0 ? tirar(0, 2047) : banco + 32 * tirar(0, 63)));
    },
    // Un paso y un inicio cualesquiera.
    () => {
      const paso = tirar(0, 64);
      const inicio = tirar(0, 63);
      return carriles.map((carril) => inicio + paso * carril);
    },
  ];
  return Array.from({ length: cuantos }, () => ({
    grupo: 'azar',
    bytes: 4,
    elementos: (familias[tirar(0, familias.length - 1)] ?? (() => carriles))(),
  }));
}

export function casos(alAzar: number = AL_AZAR): Caso[] {
  const pasos: Caso[] = Array.from({ length: 65 }, (_, paso) => ({
    grupo: 'paso',
    bytes: 4,
    elementos: palabrasDe({ tipo: 'paso', paso, inicio: 0 }),
  }));
  const columnas: Caso[] = Array.from({ length: 5 }, (_, relleno) =>
    Array.from({ length: 32 }, (_, columna): Caso => ({
      grupo: 'columna',
      bytes: 4,
      elementos: palabrasDe({ tipo: 'columna', columna, relleno }),
    })),
  ).flat();
  const barajadas: Caso[] = Array.from({ length: 32 }, (_, columna) => ({
    grupo: 'columna-barajada',
    bytes: 4,
    elementos: palabrasDe({ tipo: 'columna-barajada', columna }),
  }));
  const bits: Caso[] = Array.from({ length: 6 }, (_, desde5) =>
    [0, 1].map((relleno): Caso => ({
      grupo: 'bits-al-reves',
      bytes: 4,
      elementos: palabrasDe({ tipo: 'bits-al-reves', bits: desde5 + 5, relleno }),
    })),
  ).flat();
  const anchas: Caso[] = ([8, 16] as const).flatMap((bytes) =>
    Array.from({ length: 9 }, (_, paso): Caso => ({
      grupo: 'ancha',
      bytes,
      elementos: palabrasDe({ tipo: 'paso', paso, inicio: 0 }),
    })),
  );
  return [...pasos, ...columnas, ...barajadas, ...bits, ...casosAlAzar(alAzar), ...anchas];
}

/** Huella de la lista de patrones: si cambia el generador, las medidas guardadas ya no le corresponden. */
export const huellaDeLosCasos = (lista: readonly Caso[]): string =>
  createHash('sha256')
    .update(lista.map(({ bytes, elementos }) => `${bytes} ${elementos.join(' ')}`).join('\n'))
    .digest('hex');
