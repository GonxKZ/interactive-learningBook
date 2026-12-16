/**
 * Excepciones declaradas junto al texto: `prosa-permite triada, guion-largo: motivo`.
 *
 * Una excepción tiene que decir por qué, y tiene que hacer falta. Las dos cosas se comprueban: un permiso
 * sin motivo o que ya no calla nada es un error, para que no se acumulen permisos olvidados.
 */
import type { Descripcion } from './regla.ts';

export type Comentario =
  | { readonly clase: 'ajeno' }
  | { readonly clase: 'orden-desconocida'; readonly orden: string }
  | { readonly clase: 'permiso'; readonly reglas: readonly string[]; readonly motivo: string };

const ORDEN = /^\s*prosa-([\p{L}-]*)\s*([^]*)$/u;

export function leerComentario(texto: string): Comentario {
  const partes = ORDEN.exec(texto);
  if (partes === null) return { clase: 'ajeno' };
  const [, orden = '', resto = ''] = partes;
  if (orden !== 'permite') return { clase: 'orden-desconocida', orden };
  const dosPuntos = resto.indexOf(':');
  const lista = dosPuntos === -1 ? resto : resto.slice(0, dosPuntos);
  return {
    clase: 'permiso',
    reglas: lista.split(/[\s,]+/u).filter((regla) => regla !== ''),
    motivo: dosPuntos === -1 ? '' : resto.slice(dosPuntos + 1).trim(),
  };
}

export const REGLAS_DE_EXCEPCIONES: readonly Descripcion[] = [
  {
    id: 'excepcion-sin-motivo',
    gravedad: 'error',
    familia: 'excepciones',
    detecta: 'Una excepción que no dice por qué.',
    porQue: 'Sin el motivo, quien venga después no sabe si el permiso sigue teniendo sentido.',
    arreglo:
      'Escribe el motivo después de los dos puntos: `prosa-permite triada: son los tres estados del proceso`.',
  },
  {
    id: 'excepcion-innecesaria',
    gravedad: 'error',
    familia: 'excepciones',
    detecta: 'Una excepción que ya no calla ningún aviso.',
    porQue:
      'El texto cambió y el permiso se quedó. Si se deja, tapará un problema nuevo sin que nadie lo vea.',
    arreglo: 'Quita esa regla del comentario, o el comentario entero.',
  },
  {
    id: 'excepcion-desconocida',
    gravedad: 'error',
    familia: 'excepciones',
    detecta: 'Un comentario de revisión con una orden o una regla que no existen.',
    porQue: 'Un permiso mal escrito no permite nada, y el aviso que pretendía callar sigue saliendo.',
    arreglo:
      'Se escribe `prosa-permite` seguido de los identificadores de las reglas, dos puntos y el motivo.',
  },
];
