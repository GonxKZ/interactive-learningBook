/**
 * Los doce pases del capítulo y dónde va cada textura en la memoria. Las vidas salen de lo que lee y escribe cada
 * pase, y los sitios se reparten igual que en `ejemplos/grafo-del-fotograma/fotograma`.
 */
import type { Fotograma } from './fotograma.ts';

export type Textura = keyof Fotograma;

export interface Pase {
  readonly id: string;
  readonly nombre: string;
  readonly lee: readonly Textura[];
  readonly escribe: readonly Textura[];
}
export const PASES: readonly Pase[] = [
  { id: 'sombras', nombre: 'sombras', lee: [], escribe: ['sombras'] },
  { id: 'profundidad', nombre: 'profundidad', lee: [], escribe: ['profundidad'] },
  { id: 'geometria', nombre: 'geometría', lee: ['profundidad'], escribe: ['color', 'normales', 'material'] },
  { id: 'oclusion', nombre: 'oclusión', lee: ['profundidad', 'normales'], escribe: ['oclusion'] },
  { id: 'difuminar', nombre: 'difuminar', lee: ['oclusion'], escribe: ['suave'] },
  {
    id: 'iluminar',
    nombre: 'iluminar',
    lee: ['profundidad', 'color', 'normales', 'material', 'sombras', 'suave'],
    escribe: ['luz'],
  },
  { id: 'desenfocar', nombre: 'desenfocar', lee: ['profundidad', 'luz'], escribe: ['enfocada'] },
  { id: 'brillos', nombre: 'brillos', lee: ['enfocada'], escribe: ['brillos'] },
  { id: 'tono', nombre: 'tono', lee: ['enfocada', 'brillos'], escribe: ['imagen'] },
  { id: 'alisar', nombre: 'alisar', lee: ['imagen'], escribe: ['lisa'] },
  // Lo que pinta no lo lee nadie, así que no se ejecuta y no le alarga la vida a las normales.
  { id: 'ver-normales', nombre: 'ver normales', lee: [], escribe: [] },
  { id: 'presentar', nombre: 'presentar', lee: ['lisa'], escribe: [] },
];

export const PIXELES = 1920 * 1080;
const MIDEN: readonly (readonly [Textura, bytes: number])[] = [
  ['sombras', 2048 * 2048 * 4],
  ['profundidad', PIXELES * 4],
  ['color', PIXELES * 4],
  ['normales', PIXELES * 4],
  ['material', PIXELES * 4],
  ['oclusion', PIXELES],
  ['suave', PIXELES],
  ['luz', PIXELES * 8],
  ['enfocada', PIXELES * 8],
  ['brillos', PIXELES * 2],
  ['imagen', PIXELES * 4],
  ['lisa', PIXELES * 4],
];

export interface Puesta {
  readonly id: Textura;
  readonly bytes: number;
  /** El primer pase que la pinta y el último que la lee, contando desde 1. */
  readonly desde: number;
  readonly hasta: number;
  /** En qué byte de la memoria empieza. */
  readonly empieza: number;
}

const vidaDe = (id: Textura): readonly [desde: number, hasta: number] => [
  PASES.findIndex(({ escribe }) => escribe.includes(id)) + 1,
  PASES.findLastIndex(({ lee }) => lee.includes(id)) + 1,
];

/** De mayor a menor, cada una al primer hueco que no use otra mientras ella vive. */
function repartir(): readonly Puesta[] {
  const BLOQUE = 65_536;
  const alineado = (byte: number): number => Math.ceil(byte / BLOQUE) * BLOQUE;
  const puestas: Puesta[] = [];
  for (const [id, bytes] of [...MIDEN].sort(([, a], [, b]) => b - a)) {
    const [desde, hasta] = vidaDe(id);
    const estorban = puestas
      .filter((otra) => otra.desde <= hasta && desde <= otra.hasta)
      .sort((a, b) => a.empieza - b.empieza);
    let empieza = 0;
    for (const otra of estorban)
      if (otra.empieza < empieza + bytes) empieza = Math.max(empieza, alineado(otra.empieza + otra.bytes));
    puestas.push({ id, bytes, desde, hasta, empieza });
  }
  return puestas;
}
export const PUESTAS = repartir();
/** Los bytes que hacen falta entre todas. */
export const ENTERA = Math.max(...PUESTAS.map(({ empieza, bytes }) => empieza + bytes));
