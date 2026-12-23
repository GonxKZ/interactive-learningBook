/**
 * Vocabulario cerrado de relaciones entre piezas.
 *
 * Que sean pocas y siempre las mismas es lo que permite aprender a leerlas: quien entiende qué
 * significa «necesita a» en un procesador lo entiende igual en un consenso distribuido. Cada una se
 * lee desde los dos extremos.
 */
import type { Cita, IdLamina, IdPieza } from '../compartido/identificadores.ts';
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

/**
 * Lo que se pone detrás del nombre de la otra pieza, en las dos direcciones. No concuerda con ninguna de las dos, porque
 * pueden ser varias: «esto» es la pieza de la que se habla.
 */
export interface DosLados {
  /** De origen a destino: «la L1, *adonde van sus datos*». */
  readonly directa: string;
  /** De destino a origen: «la L2, *de donde vienen sus datos*». */
  readonly inversa: string;
}

/**
 * Nombre propio de un vínculo en su disciplina. En un modelo de memoria no basta «ocurre antes que»:
 * hay que distinguir «está antes en el programa», «lee de» y «se sincroniza con». Cada matiz es un caso
 * particular de un verbo común, así que quien no lo conozca entiende lo esencial.
 */
export interface Matiz {
  readonly id: string;
  readonly verbo: TipoDeRelacion;
  readonly directa: string;
  readonly inversa: string;
  /** «synchronizes-with». */
  readonly ingles?: string;
  readonly queSignifica: string;
  /** Sin esto, detrás del nombre se dice lo de su verbo común. */
  readonly detras?: DosLados;
}

/**
 * En las láminas, además, se dice qué es la otra pieza para la que se lee: «la alimentación, *de donde viene su
 * corriente*». El verbo común hablaría de datos.
 */
export interface MatizDeLamina extends Matiz {
  readonly detras: DosLados;
}

/** De las piezas de un grupo, cuántas tienen que seguir en pie: tres de cinco réplicas, uno de dos caminos. */
export interface Quorum {
  readonly grupo: string;
  readonly minimo: number;
}

export interface Relacion {
  readonly tipo: TipoDeRelacion;
  readonly desde: IdPieza;
  readonly hacia: IdPieza;
  /** Lámina en la que está la pieza de destino, si no es esta. */
  readonly enLamina?: IdLamina;
  /** Qué viaja por este vínculo o por qué existe. Nunca una repetición del verbo. */
  readonly explicacion: string;
  /** Identificador de uno de los matices que declara la lámina o el laboratorio. */
  readonly matiz?: string;
  /** Solo con `necesita`. Sin él, la pieza de destino es imprescindible. */
  readonly quorum?: Quorum;
  readonly categoria?: CategoriaEpistemica;
  readonly cita?: Cita;
}
