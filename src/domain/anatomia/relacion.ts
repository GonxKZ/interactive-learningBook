/**
 * Vocabulario cerrado de relaciones entre piezas.
 *
 * Que sean pocas y siempre las mismas es lo que permite aprender a leerlas: quien entiende qué
 * significa «necesita a» en un procesador lo entiende igual en un consenso distribuido. Cada una se
 * lee desde los dos extremos.
 */
import type { Cita } from '../compartido/identificadores.ts';
import type { CategoriaEpistemica } from '../epistemologia/categoria.ts';

export const TIPOS_DE_RELACION = [
  'alimenta',
  'controla',
  'traduce',
  'apunta',
  'posee',
  'describe',
  'protege',
  'espera',
  'invalida',
  'copia',
  'transforma',
  'precede',
  'necesita',
  'compite',
  'acuerda',
  'equivale',
] as const;
export type TipoDeRelacion = (typeof TIPOS_DE_RELACION)[number];

export interface LecturaDeRelacion {
  /** De origen a destino: «la caché L2 *entrega datos a* la L1». */
  readonly directa: string;
  /** De destino a origen: «la L1 *recibe datos de* la L2». */
  readonly inversa: string;
  /** El vínculo es mutuo y no tiene dirección. */
  readonly simetrica: boolean;
}

export const LECTURAS: Readonly<Record<TipoDeRelacion, LecturaDeRelacion>> = {
  alimenta: { directa: 'entrega datos a', inversa: 'recibe datos de', simetrica: false },
  controla: { directa: 'gobierna a', inversa: 'obedece a', simetrica: false },
  traduce: { directa: 'traduce para', inversa: 'recibe la traducción de', simetrica: false },
  apunta: { directa: 'apunta a', inversa: 'es apuntado por', simetrica: false },
  posee: { directa: 'es dueño de', inversa: 'pertenece a', simetrica: false },
  describe: { directa: 'describe a', inversa: 'está descrito por', simetrica: false },
  protege: { directa: 'protege a', inversa: 'está protegido por', simetrica: false },
  espera: { directa: 'espera a', inversa: 'hace esperar a', simetrica: false },
  invalida: { directa: 'invalida a', inversa: 'es invalidado por', simetrica: false },
  copia: { directa: 'es copia de', inversa: 'tiene copia en', simetrica: false },
  transforma: { directa: 'se convierte en', inversa: 'procede de', simetrica: false },
  precede: { directa: 'ocurre antes que', inversa: 'ocurre después de', simetrica: false },
  necesita: { directa: 'necesita a', inversa: 'sostiene a', simetrica: false },
  compite: { directa: 'compite con', inversa: 'compite con', simetrica: true },
  acuerda: { directa: 'se pone de acuerdo con', inversa: 'se pone de acuerdo con', simetrica: true },
  equivale: { directa: 'equivale a', inversa: 'equivale a', simetrica: true },
};

/** Camino desde la raíz del dibujo: «nucleo/l1d/conjunto-3/via-1». La jerarquía está en el nombre. */
export type IdPieza = string;

export interface Relacion {
  readonly tipo: TipoDeRelacion;
  readonly desde: IdPieza;
  readonly hacia: IdPieza;
  /** Qué viaja por este vínculo o por qué existe. Nunca una repetición del verbo. */
  readonly explicacion: string;
  readonly categoria?: CategoriaEpistemica;
  readonly cita?: Cita;
}
