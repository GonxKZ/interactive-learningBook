/**
 * Casos reproducibles del contraste de coma flotante: idénticos en C (`flotante.c`), en
 * `contrastar.ts` y en la prueba de integración continua sin compilador (`coma-flotante.prueba.ts`).
 */
import {
  FORMATOS_FLOTANTE,
  MODOS_DE_REDONDEO,
  decodificarFlotante,
  dividirFlotantes,
  multiplicarFlotantes,
  restarFlotantes,
  sumarFlotantes,
  type FormatoFlotante,
  type ModoDeRedondeo,
  type OperacionFlotante,
} from '#dominio/laboratorios/lab01/comun/flotante.ts';

export const FORMATOS_DE_CONTRASTE = ['binary16', 'binary32', 'binary64'] as const;
export type FormatoDeContraste = (typeof FORMATOS_DE_CONTRASTE)[number];

export const OPERACIONES_DE_CONTRASTE: readonly OperacionFlotante[] = [
  'sumar',
  'restar',
  'multiplicar',
  'dividir',
];

const M64 = (1n << 64n) - 1n;

/** splitmix64 idéntico al de `flotante.c`. */
export function crearSorteo(semilla: bigint): () => bigint {
  let estado = semilla & M64;
  return () => {
    estado = (estado + 0x9e37_79b9_7f4a_7c15n) & M64;
    let z = estado;
    z = ((z ^ (z >> 30n)) * 0xbf58_476d_1ce4_e5b9n) & M64;
    z = ((z ^ (z >> 27n)) * 0x94d0_49bb_1331_11ebn) & M64;
    return z ^ (z >> 31n);
  };
}

/** Casos frontera IEEE 754 por formato: ceros, subnormales, normales extremos, potencias de dos, ±∞ y NaN. */
export function fronterasDeFormato(formato: FormatoFlotante): readonly bigint[] {
  const s = formato.bitSigno;
  const f = BigInt(formato.bitsFraccion);
  const sesgo = BigInt(formato.sesgo);
  const uno = sesgo << f;
  const dos = (sesgo + 1n) << f;
  const medio = (sesgo - 1n) << f;
  const minSub = 1n;
  const maxSub = formato.mascaraFrac;
  const minNorm = 1n << f;
  const maxNorm = formato.maxFinitoPositivo;
  const inf = formato.infinitoPositivo;
  const qnan = formato.nanCanonico;
  const snan = formato.infinitoPositivo | 1n;
  const casiDos = uno | formato.mascaraFrac;
  const unoMasUlp = uno | 1n;
  const positivos = [
    0n,
    minSub,
    2n,
    maxSub,
    minNorm,
    minNorm | 1n,
    medio,
    uno,
    unoMasUlp,
    casiDos,
    dos,
    maxNorm - 1n,
    maxNorm,
    inf,
    qnan,
    snan,
  ];
  return [...positivos, ...positivos.map((v) => v | s)];
}

/**
 * Genera una pareja (a, b) de patrones de bits con mezcla de valores uniformes, cercanos en exponente
 * (para forzar cancelación y empates a media ULP) y subnormales. Idéntica a `sortear_par` en C.
 */
export function sortearPar(sorteo: () => bigint, formato: FormatoFlotante): readonly [bigint, bigint] {
  const mask = (1n << BigInt(formato.anchura)) - 1n;
  const brutoA = sorteo() & mask;
  const brutoB = sorteo() & mask;
  const selector = Number(sorteo() & 7n);
  if (selector < 4) return [brutoA, brutoB];

  const f = BigInt(formato.bitsFraccion);
  const signoA = brutoA & formato.bitSigno;
  const signoB = brutoB & formato.bitSigno;
  const fracA = brutoA & formato.mascaraFrac;
  const fracB = brutoB & formato.mascaraFrac;

  if (selector === 4) {
    // Misma ventana o ventana vecina: fuerza cancelación catastrófica y empates exactos.
    const expA = (brutoA >> f) & formato.mascaraExp;
    const delta = (sorteo() & 7n) - 3n;
    const expB =
      expA + delta < 0n ? 0n : expA + delta > formato.mascaraExp ? formato.mascaraExp : expA + delta;
    return [signoA | (expA << f) | fracA, signoB | (expB << f) | fracB];
  }
  if (selector === 5) {
    // Subnormales y transición subnormal <-> normal.
    const expA = sorteo() & 3n;
    const expB = sorteo() & 3n;
    return [signoA | (expA << f) | fracA, signoB | (expB << f) | fracB];
  }
  if (selector === 6) {
    // Zona de desbordamiento cerca de maxFinite.
    const base = BigInt(formato.expMax - 3);
    const expA = base + (sorteo() & 3n);
    const expB = base + (sorteo() & 3n);
    return [signoA | (expA << f) | fracA, signoB | (expB << f) | fracB];
  }
  // Diferencia de exponentes alrededor de la precisión p: fuerza bits de guarda y pegajoso.
  const expA = BigInt(
    Math.max(1, Math.min(formato.expMax - 1, formato.sesgo + Number((sorteo() & 31n) - 16n))),
  );
  const salto = BigInt(formato.bitsFraccion - 2 + Number(sorteo() & 7n));
  const expB = expA > salto ? expA - salto : 0n;
  return [signoA | (expA << f) | fracA, signoB | (expB << f) | fracB];
}

export function semillaDeGrupo(
  semillaBase: bigint,
  indiceFormato: number,
  indiceModo: number,
  indiceOperacion: number,
): bigint {
  return (
    (semillaBase +
      BigInt(indiceFormato + 1) * 0x1000_0000_0001n +
      BigInt(indiceModo + 1) * 0x0001_0000_0007n +
      BigInt(indiceOperacion + 1) * 0x0000_0100_0013n) &
    M64
  );
}

/**
 * Canónica de comparación IEEE 754: todo NaN se reduce al mismo marcador (IEEE 754-2019 §6.2 no fija
 * la carga ni el signo de un NaN), mientras que cada finito, subnormal, ±0 y ±∞ se compara bit a bit.
 */
export function normalizarResultadoParaComparar(formato: FormatoFlotante, patron: bigint): bigint {
  return decodificarFlotante(formato, patron).clase === 'nan' ? formato.nanCanonico : patron;
}

export function ejecutarOperacionMotor(
  formato: FormatoFlotante,
  operacion: OperacionFlotante,
  a: bigint,
  b: bigint,
  modo: ModoDeRedondeo,
): bigint {
  switch (operacion) {
    case 'sumar':
      return sumarFlotantes(formato, a, b, modo);
    case 'restar':
      return restarFlotantes(formato, a, b, modo);
    case 'multiplicar':
      return multiplicarFlotantes(formato, a, b, modo);
    case 'dividir':
      return dividirFlotantes(formato, a, b, modo);
  }
}

export interface ClaveDeGrupo {
  readonly formato: FormatoDeContraste;
  readonly modo: ModoDeRedondeo;
  readonly operacion: OperacionFlotante;
  readonly indiceFormato: number;
  readonly indiceModo: number;
  readonly indiceOperacion: number;
}

export function gruposDeContraste(): readonly ClaveDeGrupo[] {
  const lista: ClaveDeGrupo[] = [];
  FORMATOS_DE_CONTRASTE.forEach((formato, indiceFormato) => {
    MODOS_DE_REDONDEO.forEach((modo, indiceModo) => {
      OPERACIONES_DE_CONTRASTE.forEach((operacion, indiceOperacion) => {
        lista.push({ formato, modo, operacion, indiceFormato, indiceModo, indiceOperacion });
      });
    });
  });
  return lista;
}

export function formatoPorNombre(nombre: FormatoDeContraste): FormatoFlotante {
  return FORMATOS_FLOTANTE[nombre];
}
