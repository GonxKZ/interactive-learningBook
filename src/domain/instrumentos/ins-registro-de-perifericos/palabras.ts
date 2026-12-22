/** Cómo se llaman en español las luces, las patas y los bytes del instrumento. */
import { bitsDe } from './estado.ts';
import type { Externo } from './estado.ts';
import { enCifras } from './programa.ts';

const LUCES = ['luz azul', 'luz verde'] as const;

export const nombreDeLuz = (bit: number): string => LUCES[bit] ?? `luz ${bit}`;

export function enumerar(cosas: readonly string[]): string {
  const ultima = cosas.at(-1) ?? '';
  return cosas.length < 2 ? ultima : `${cosas.slice(0, -1).join(', ')} y ${ultima}`;
}

export const lasLuces = (bits: number): string =>
  enumerar(bitsDe(bits).map((bit) => `la ${nombreDeLuz(bit)}`));

const numerados = (uno: string, varios: string, bits: number): string => {
  const cuales = bitsDe(bits).map(String);
  return `${cuales.length === 1 ? uno : varios} ${enumerar(cuales)}`;
};

export const losBits = (bits: number): string => numerados('el bit', 'los bits', bits);

export const losAvisos = (bits: number): string =>
  numerados('el aviso de la pata', 'los avisos de las patas', bits);

const esLetra = (byte: number): boolean => /^[a-z]$/iu.test(String.fromCharCode(byte));

export const elByte = (byte: number): string =>
  esLetra(byte) ? `la letra «${String.fromCharCode(byte)}»` : `el byte ${enCifras(byte)}`;

export const loQuePasaFuera = (suceso: Externo): string => {
  switch (suceso.tipo) {
    case 'enciende':
      return `La otra parte del programa enciende ${lasLuces(suceso.bits)}`;
    case 'avisa':
      return `Cambia la pata ${suceso.pata}`;
    case 'letra':
      return `Llega ${elByte(suceso.letra)}`;
  }
};

const varias = (bits: number): boolean => bitsDe(bits).length > 1;

/** «había» o «habían», según cuántos bits sean. */
export const segun = (bits: number, uno: string, varios: string): string => (varias(bits) ? varios : uno);
