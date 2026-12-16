/**
 * Fichas (tokens) del lenguaje L: palabras reservadas, blandas, literales y símbolos.
 */
import type { Tramo } from './posicion.ts';

export const PALABRAS_RESERVADAS = [
  'sea',
  'var',
  'fn',
  'regla',
  'estructura',
  'si',
  'sino',
  'para',
  'en',
  'devuelve',
  'cierto',
  'falso',
  'no',
  'con',
] as const;

export type PalabraReservada = (typeof PALABRAS_RESERVADAS)[number];

export const PALABRAS_BLANDAS = ['y', 'o'] as const;

export type TipoDeFicha =
  | PalabraReservada
  | 'identificador'
  | 'entero'
  | 'real'
  | 'texto'
  | 'flecha'
  | 'punto-punto'
  | 'igual-igual'
  | 'distinto'
  | 'menor-igual'
  | 'mayor-igual'
  | 'mas-mas'
  | 'mas'
  | 'menos'
  | 'estrella'
  | 'barra'
  | 'porcentaje'
  | 'menor'
  | 'mayor'
  | 'igual'
  | 'abre-paren'
  | 'cierra-paren'
  | 'abre-llave'
  | 'cierra-llave'
  | 'coma'
  | 'dos-puntos'
  | 'punto-coma'
  | 'punto'
  | 'fin';

export type ReglaLexica =
  | 'palabra-reservada'
  | 'palabra-blanda'
  | 'identificador'
  | 'entero'
  | 'real'
  | 'texto'
  | 'simbolo-doble'
  | 'simbolo'
  | 'fin';

export interface Ficha {
  readonly tipo: TipoDeFicha;
  readonly lexema: string;
  readonly tramo: Tramo;
  readonly regla: ReglaLexica;
  readonly valorEntero?: bigint;
  readonly valorReal?: number;
  readonly valorTexto?: string;
  readonly esPalabraBlanda?: true;
}

/** Versión plana y serializable de una ficha para el historial del contrato `Motor`. */
export interface FichaPlana {
  readonly tipo: TipoDeFicha;
  readonly lexema: string;
  readonly tramo: Tramo;
  readonly regla: ReglaLexica;
  readonly valorTexto?: string;
  readonly esPalabraBlanda?: true;
}

export const MAPA_RESERVADAS: ReadonlyMap<string, PalabraReservada> = new Map(
  PALABRAS_RESERVADAS.map((palabra) => [palabra, palabra]),
);

export const CONJUNTO_BLANDAS: ReadonlySet<string> = new Set(PALABRAS_BLANDAS);

export function aplanarFicha(ficha: Ficha): FichaPlana {
  let valorTexto: string | undefined;
  if (ficha.valorEntero !== undefined) valorTexto = ficha.valorEntero.toString();
  else if (ficha.valorReal !== undefined) valorTexto = String(ficha.valorReal);
  else if (ficha.valorTexto !== undefined) valorTexto = ficha.valorTexto;

  return {
    tipo: ficha.tipo,
    lexema: ficha.lexema,
    tramo: ficha.tramo,
    regla: ficha.regla,
    ...(valorTexto !== undefined ? { valorTexto } : {}),
    ...(ficha.esPalabraBlanda === true ? { esPalabraBlanda: true as const } : {}),
  };
}

export function describirFicha(ficha: Ficha): string {
  if (ficha.tipo === 'fin') return 'el final del programa';
  if (ficha.tipo === 'texto') return `el texto ${ficha.lexema}`;
  return `«${ficha.lexema}»`;
}
