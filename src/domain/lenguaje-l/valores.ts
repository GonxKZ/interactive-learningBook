/**
 * Valores en ejecución, aritmética exacta de 64 bits e IEEE 754, formato de números y
 * representación de partículas compartida por el intérprete y la máquina virtual.
 */
import type { IdNativaResuelta } from './tipos.ts';

export const PRESUPUESTO_MAXIMO = 1_000_000;
export const ENT_MIN = -9_223_372_036_854_775_808n;
export const ENT_MAX = 9_223_372_036_854_775_807n;
const LIMITE_ENT_NUM = 9_223_372_036_854_775_808;

export type ClaseErrorEjecucion =
  'desbordamiento' | 'division-por-cero' | 'conversion-invalida' | 'presupuesto-agotado' | 'id-cambiado';

export const CODIGO_ERROR_EJECUCION: Readonly<Record<ClaseErrorEjecucion, number>> = {
  desbordamiento: 1,
  'division-por-cero': 2,
  'conversion-invalida': 3,
  'presupuesto-agotado': 4,
  'id-cambiado': 5,
};

export interface ErrorDeEjecucion {
  readonly clase: ClaseErrorEjecucion;
  readonly mensaje: string;
  readonly linea: number;
  readonly columna: number;
}

export interface Particula {
  readonly id: bigint;
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  readonly edad: bigint;
}

export interface OpcionesAnfitrion {
  readonly radio?: number;
  readonly lado?: number;
  readonly presupuesto?: number;
}

export interface ResultadoEjecucion {
  readonly salida: readonly string[];
  readonly error: ErrorDeEjecucion | null;
  readonly presupuestoGastado: number;
}

export interface ErrorDeRegla {
  readonly regla: string;
  readonly particulaId: bigint;
  readonly error: ErrorDeEjecucion;
}

export interface ResultadoPasoParticulas {
  readonly particulas: readonly Particula[];
  readonly salida: readonly string[];
  readonly errores: readonly ErrorDeRegla[];
  readonly presupuestoPorRegla: readonly number[];
}

export type ResultadoOperacion<T> =
  | { readonly ok: true; readonly valor: T }
  | { readonly ok: false; readonly clase: ClaseErrorEjecucion; readonly mensaje: string };

export function sumarEnt(a: bigint, b: bigint): ResultadoOperacion<bigint> {
  const r = a + b;
  if (r < ENT_MIN || r > ENT_MAX) {
    return { ok: false, clase: 'desbordamiento', mensaje: 'desbordamiento al sumar dos `Ent`' };
  }
  return { ok: true, valor: r };
}

export function restarEnt(a: bigint, b: bigint): ResultadoOperacion<bigint> {
  const r = a - b;
  if (r < ENT_MIN || r > ENT_MAX) {
    return { ok: false, clase: 'desbordamiento', mensaje: 'desbordamiento al restar dos `Ent`' };
  }
  return { ok: true, valor: r };
}

export function multiplicarEnt(a: bigint, b: bigint): ResultadoOperacion<bigint> {
  const r = a * b;
  if (r < ENT_MIN || r > ENT_MAX) {
    return { ok: false, clase: 'desbordamiento', mensaje: 'desbordamiento al multiplicar dos `Ent`' };
  }
  return { ok: true, valor: r };
}

export function negarEnt(a: bigint): ResultadoOperacion<bigint> {
  if (a === ENT_MIN) {
    return { ok: false, clase: 'desbordamiento', mensaje: 'desbordamiento al negar el mínimo de `Ent`' };
  }
  return { ok: true, valor: -a };
}

export function dividirEnt(a: bigint, b: bigint): ResultadoOperacion<bigint> {
  if (b === 0n) {
    return { ok: false, clase: 'division-por-cero', mensaje: 'división entera por cero' };
  }
  if (a === ENT_MIN && b === -1n) {
    return {
      ok: false,
      clase: 'desbordamiento',
      mensaje: 'desbordamiento al dividir el mínimo de `Ent` entre -1',
    };
  }
  return { ok: true, valor: a / b };
}

export function moduloEnt(a: bigint, b: bigint): ResultadoOperacion<bigint> {
  if (b === 0n) {
    return { ok: false, clase: 'division-por-cero', mensaje: 'resto entero por cero' };
  }
  if (a === ENT_MIN && b === -1n) {
    return { ok: true, valor: 0n };
  }
  return { ok: true, valor: a % b };
}

export function absEnt(a: bigint): ResultadoOperacion<bigint> {
  if (a === ENT_MIN) {
    return { ok: false, clase: 'desbordamiento', mensaje: 'desbordamiento en `abs` del mínimo de `Ent`' };
  }
  return { ok: true, valor: a < 0n ? -a : a };
}

export function convertirNumAEnt(x: number): ResultadoOperacion<bigint> {
  if (!Number.isFinite(x) || x < -LIMITE_ENT_NUM || x >= LIMITE_ENT_NUM) {
    return {
      ok: false,
      clase: 'conversion-invalida',
      mensaje: `no se puede convertir ${formatearNum(x)} a \`Ent\``,
    };
  }
  const truncado = Math.trunc(x);
  return { ok: true, valor: truncado === 0 ? 0n : BigInt(truncado) };
}

/** Mínimo IEEE 754-2019: propaga `nan` y considera `-0.0 < 0.0`. */
export function minNum(a: number, b: number): number {
  if (Number.isNaN(a) || Number.isNaN(b)) return Number.NaN;
  if (a === 0 && b === 0) return Object.is(a, -0) || Object.is(b, -0) ? -0 : 0;
  return a < b ? a : b;
}

/** Máximo IEEE 754-2019: propaga `nan` y considera `-0.0 < 0.0`. */
export function maxNum(a: number, b: number): number {
  if (Number.isNaN(a) || Number.isNaN(b)) return Number.NaN;
  if (a === 0 && b === 0) return Object.is(a, -0) && Object.is(b, -0) ? -0 : 0;
  return a > b ? a : b;
}

/** Formato de `texto(x)` para `Num` (sección 7.1): cifras más cortas como ECMAScript, con `inf`, `-inf` y `nan`. */
export function formatearNum(x: number): string {
  if (Number.isNaN(x)) return 'nan';
  if (x === Number.POSITIVE_INFINITY) return 'inf';
  if (x === Number.NEGATIVE_INFINITY) return '-inf';
  if (x === 0) return '0';
  return String(x);
}

/** Redondea los campos reales de una partícula al binary32 (`float`) de la simulación «P». */
export function redondearParticula(p: Particula): Particula {
  return {
    id: p.id,
    x: Math.fround(p.x),
    y: Math.fround(p.y),
    vx: Math.fround(p.vx),
    vy: Math.fround(p.vy),
    edad: p.edad,
  };
}

export const INDICE_NATIVA: Readonly<Record<IdNativaResuelta, number>> = {
  escribe: 0,
  texto_e: 1,
  texto_n: 2,
  texto_b: 3,
  texto_t: 4,
  raiz: 5,
  suelo: 6,
  num: 7,
  ent: 8,
  abs_e: 9,
  abs_n: 10,
  min_e: 11,
  min_n: 12,
  max_e: 13,
  max_n: 14,
};

export const NATIVA_POR_INDICE: readonly IdNativaResuelta[] = [
  'escribe',
  'texto_e',
  'texto_n',
  'texto_b',
  'texto_t',
  'raiz',
  'suelo',
  'num',
  'ent',
  'abs_e',
  'abs_n',
  'min_e',
  'min_n',
  'max_e',
  'max_n',
];
