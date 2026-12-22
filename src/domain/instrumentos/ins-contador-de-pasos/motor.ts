/**
 * Un algoritmo, un contador y una tabla. Cada avance ejecuta el algoritmo entero con un `n` mayor y apunta
 * cuántas operaciones ha hecho.
 */
import type { Invariante, Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { contar, suelo, tope } from './contar.ts';
import type { Prueba } from './contar.ts';
import { examinar, piezas } from './piezas.ts';
import { describir, narrar } from './relato.ts';

export interface Configuracion extends Prueba {
  /** El primer `n` y el mayor que se prueba. */
  readonly desde: number;
  readonly hasta: number;
  /** Cómo crece `n` en cada avance. */
  readonly avance: 'doblar' | 'sumar-uno';
}

export interface Fila {
  readonly n: number;
  readonly pasos: number;
}

export interface Estado {
  readonly configuracion: Configuracion;
  /** De menor a mayor `n`. */
  readonly filas: readonly Fila[];
}

export type Accion = { readonly tipo: 'probar' } | { readonly tipo: 'probar-con'; readonly n: number };

export type Suceso =
  | {
      readonly tipo: 'contado' | 'ya-estaba';
      readonly algoritmo: Prueba['algoritmo'];
      readonly fila: Fila;
      /** La fila de justo encima, con la que se compara. */
      readonly anterior: Fila | null;
    }
  | { readonly tipo: 'no-vale'; readonly hasta: number }
  | { readonly tipo: 'tabla-llena'; readonly hasta: number };

export const anteriorA = ({ filas }: Estado, n: number): Fila | null =>
  filas.findLast((fila) => fila.n < n) ?? null;

/** El `n` que toca, o `null` si ya no cabe ninguno. */
export function proximo({ filas, configuracion: { desde, hasta, avance } }: Estado): number | null {
  const ultima = filas.at(-1);
  if (ultima === undefined) return desde;
  const n = avance === 'doblar' ? ultima.n * 2 : ultima.n + 1;
  return n <= hasta ? n : null;
}

function iniciar(pedida: Configuracion): Estado {
  const desde = Math.max(1, Math.floor(pedida.desde));
  return {
    configuracion: { ...pedida, desde, hasta: Math.max(desde, Math.floor(pedida.hasta)) },
    filas: [],
  };
}

function probar(estado: Estado, n: number): Transicion<Estado, Suceso> {
  const { configuracion, filas } = estado;
  const { algoritmo } = configuracion;
  const anterior = anteriorA(estado, n);
  const hecha = filas.find((fila) => fila.n === n);
  if (hecha !== undefined) {
    return { estado, sucesos: [{ tipo: 'ya-estaba', algoritmo, fila: hecha, anterior }] };
  }
  const fila: Fila = { n, pasos: contar(configuracion, n) };
  return {
    estado: { ...estado, filas: [...filas, fila].toSorted((una, otra) => una.n - otra.n) },
    sucesos: [{ tipo: 'contado', algoritmo, fila, anterior }],
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const { hasta } = estado.configuracion;
  if (accion.tipo === 'probar') {
    const n = proximo(estado);
    return n === null ? { estado, sucesos: [{ tipo: 'tabla-llena', hasta }] } : probar(estado, n);
  }
  const { n } = accion;
  if (!Number.isSafeInteger(n) || n < 1 || n > hasta) {
    return { estado, sucesos: [{ tipo: 'no-vale', hasta }] };
  }
  return probar(estado, n);
}

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'Ninguna cuenta pasa del tope que da la teoría para su `n`',
    seCumple: ({ filas, configuracion }) => filas.every(({ n, pasos }) => pasos <= tope(configuracion, n)),
  },
  {
    nombre: 'Ni baja del mínimo',
    seCumple: ({ filas, configuracion }) => filas.every(({ n, pasos }) => pasos >= suelo(configuracion, n)),
  },
  {
    nombre: 'La tabla va de menor a mayor `n` y no repite ninguno',
    seCumple: ({ filas }) => filas.every(({ n }, i) => i === 0 || n > (filas[i - 1]?.n ?? n)),
  },
];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-contador-de-pasos',
  iniciar,
  reducir,
  siguiente: (estado) => (proximo(estado) === null ? null : { tipo: 'probar' }),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes,
};
