/** Las cuentas de una tira de bits: cómo se parte en grupos y cuánto vale cada sitio. */
import type { ReactNode } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { enSuperindice } from '#dominio/numeros/racional.ts';

export interface Bit {
  readonly id: IdPieza;
  /** `null` si aún no se sabe: la casilla está, sin nada escrito. */
  readonly valor: 0 | 1 | null;
  /** Lo que vale en ese sitio si está encendido: «128», «−128», «2⁻³». */
  readonly peso: string | null;
  /** Lo que hace tocarlo, si lo cambia. Sin nada, tocarlo abre su nota. */
  readonly alTocar?: (() => void) | null;
}

export interface GrupoDeBits {
  /** `null` si el grupo no es una pieza. */
  readonly id: IdPieza | null;
  /** «signo», «byte 3». `null` si no lleva rótulo. */
  readonly nombre: string | null;
  /** De izquierda a derecha, como se leen: el que más pesa va primero. */
  readonly bits: readonly Bit[];
  /** Lo que valen juntos, debajo: la cifra hexadecimal, el byte. */
  readonly pie?: ReactNode;
}

/** De tantos en tantos desde la derecha, como se escriben: 23 bits de ocho en ocho empiezan por siete. */
export function partir<Cosa>(cosas: readonly Cosa[], cuantas: number): readonly (readonly Cosa[])[] {
  const primero = cosas.length % cuantas;
  const cortes = Array.from(
    { length: Math.floor(cosas.length / cuantas) },
    (_, cual) => primero + cuantas * cual,
  );
  const enteros = cortes.map((desde) => cosas.slice(desde, desde + cuantas));
  return primero === 0 ? enteros : [cosas.slice(0, primero), ...enteros];
}

/** Con cuatro cifras se tocaría con la de al lado. */
const CABE = 999;

/** 2ᵏ, con cifras mientras quepa: «64», «2³¹», «2⁻³». */
export function potenciaEscrita(k: number): string {
  const valor = 2 ** k;
  return k >= 0 && valor <= CABE ? String(valor) : `2${enSuperindice(k)}`;
}

/** Lo que vale un bit de un entero. Con signo, el más alto resta (C23, §6.2.6.2 ¶2). */
export const pesoDe = (posicion: number, anchura: number, conSigno: boolean): string =>
  `${conSigno && posicion === anchura - 1 ? '−' : ''}${potenciaEscrita(posicion)}`;

export type Forma = 'corta' | 'larga' | 'por-bytes' | 'cinta';

/**
 * Cómo se reparte. Una corta cabe en un renglón con lo que vale cada sitio debajo. Una larga se dobla de ocho en
 * ocho, y al principio de cada ocho se lee lo que vale el primero. Por bytes, cada fila lleva a un lado su nombre.
 */
export function formaDe(grupos: readonly GrupoDeBits[]): Forma {
  const largos = grupos.map(({ bits }) => bits.length);
  if (largos.reduce((suma, largo) => suma + largo, 0) <= 16) return 'corta';
  return largos.every((largo) => largo === 8) ? 'por-bytes' : 'larga';
}
