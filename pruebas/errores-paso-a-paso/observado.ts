/** Lo que hizo la glibc de verdad con unos cuantos programas, y cómo se le escriben y se le leen. */
import { z } from 'zod';
import { octetosDe } from '#dominio/instrumentos/ins-errores-paso-a-paso/glibc.ts';
import type { Monton } from '#dominio/instrumentos/ins-errores-paso-a-paso/glibc.ts';
import type { Instruccion, Programa } from '#dominio/instrumentos/ins-errores-paso-a-paso/programa.ts';

/** Los bytes del montón que se comparan después de cada instrucción. Lo mismo que en interprete.c. */
const BYTES_MIRADOS = 0x2000;

const esquemaDeObservacion = z.strictObject({
  /** De qué programa es: la semilla de uno al azar o el puesto de uno dirigido. */
  programa: z.int(),
  /** Una línea por instrucción ejecutada y, al final, «fin» o cómo murió. */
  lineas: z.array(z.string()),
});

/** Un proceso con el montón en una dirección y una clave. Dentro, muchos programas. */
const esquemaDeTanda = z.strictObject({
  base: z.string(),
  clave: z.string(),
  alAzar: z.array(esquemaDeObservacion),
  dirigidos: z.array(esquemaDeObservacion),
});

export const esquemaDeGrabacion = z.strictObject({
  glibc: z.string(),
  compilador: z.string(),
  fecha: z.iso.date(),
  tandas: z.array(esquemaDeTanda),
});

export type Observacion = z.infer<typeof esquemaDeObservacion>;
export type Tanda = z.infer<typeof esquemaDeTanda>;
export type Grabacion = z.infer<typeof esquemaDeGrabacion>;

const PUNTEROS = ['a', 'b', 'c', 'd'];
const hexadecimal = (octetos: readonly number[]): string =>
  octetos.map((octeto) => octeto.toString(16).padStart(2, '0')).join('');

function ordenDe(instruccion: Instruccion): string {
  const numero = (puntero: string): string => String(PUNTEROS.indexOf(puntero));
  switch (instruccion.clase) {
    case 'pedir':
      return `p${numero(instruccion.en)} ${String(instruccion.bytes)}`;
    case 'liberar':
      return `f${numero(instruccion.que)} `;
    case 'copiar':
      return `c${numero(instruccion.en)} ${hexadecimal(octetosDe(instruccion.texto).slice(0, -1))}`;
    case 'imprimir':
      return `i${numero(instruccion.que)} `;
    case 'apuntar':
      return `=${numero(instruccion.en)} ${numero(instruccion.a)}`;
  }
}

/** El programa como lo entiende interprete.c. */
export const ordenesDe = (programa: Programa): string => programa.map(ordenDe).join(';');

/** Resume el montón en 32 bits. No depende del orden y los ceros no cuentan, igual que en interprete.c. */
export function huella(monton: Monton): string {
  let suma = 0;
  for (const [i, { valor }] of monton.bytes) {
    if (valor === 0 || i >= BYTES_MIRADOS) continue;
    const mezcla = Math.imul(i * 256 + valor, 0x9e3779b1);
    suma = (suma + Math.imul(mezcla ^ (mezcla >>> 15), 0x85ebca6b)) >>> 0;
  }
  return suma.toString(16).padStart(8, '0');
}
