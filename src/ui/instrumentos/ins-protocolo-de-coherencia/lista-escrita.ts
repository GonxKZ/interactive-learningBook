/** La lista de accesos como la escribe el lector: `0 lee a; 1 escribe b`. */
import type { Configuracion } from '#dominio/instrumentos/ins-protocolo-de-coherencia/instrumento.ts';
import type { Acceso, Variable } from '#dominio/instrumentos/ins-protocolo-de-coherencia/protocolo.ts';
import { BYTES_POR_LINEA } from '#dominio/instrumentos/ins-protocolo-de-coherencia/protocolo.ts';
import { literal } from '#dominio/texto/marcado.ts';

/** `a` y `b` comparten línea, y `c` tiene la suya. */
export const VARIABLES: readonly Variable[] = [
  { nombre: 'a', byte: 0 },
  { nombre: 'b', byte: 8 },
  { nombre: 'c', byte: BYTES_POR_LINEA },
];
export const NUCLEOS_COMO_MUCHO = 3;
export const ACCESOS_COMO_MUCHO = 12;

export const escribirLista = ({ variables, lista }: Configuracion): string =>
  lista
    .map(({ nucleo, clase, variable }) => `${nucleo} ${clase} ${variables[variable]?.nombre ?? '?'}`)
    .join('; ');

/** La configuración con esa lista, o la frase que dice qué hay que corregir. */
export function leerLista(
  configuracion: Configuracion,
  escrita: string,
): Configuracion | { readonly error: string } {
  const pasos = escrita
    .split(/[;\n]/u)
    .map((paso) => paso.trim())
    .filter((paso) => paso !== '');
  if (pasos.length === 0) return { error: 'Hace falta algún acceso.' };
  if (pasos.length > ACCESOS_COMO_MUCHO)
    return { error: `Caben ${ACCESOS_COMO_MUCHO} accesos, y hay ${pasos.length}.` };
  const leidos: { readonly nucleo: number; readonly clase: Acceso['clase']; readonly nombre: string }[] = [];
  for (const paso of pasos) {
    const [, nucleo, clase, nombre = ''] = /^(\d)\s+(lee|escribe)\s+([a-z])$/u.exec(paso) ?? [];
    if (nucleo === undefined)
      return { error: `No se entiende «${literal(paso)}». Se escribe así: \`0 lee a\`.` };
    if (Number(nucleo) >= NUCLEOS_COMO_MUCHO)
      return { error: `No hay ningún núcleo ${nucleo}. Van del 0 al ${NUCLEOS_COMO_MUCHO - 1}.` };
    if (!VARIABLES.some((variable) => variable.nombre === nombre))
      return { error: `No hay ninguna variable «${literal(nombre)}». Están a, b y c.` };
    leidos.push({ nucleo: Number(nucleo), clase: clase === 'lee' ? 'lee' : 'escribe', nombre });
  }
  const variables = VARIABLES.filter(({ nombre }) => leidos.some((leido) => leido.nombre === nombre));
  // Si solo se usa `c`, su línea es la única que hay.
  const primera = Math.min(...variables.map(({ byte }) => byte));
  return {
    ...configuracion,
    nucleos: Math.max(2, ...leidos.map(({ nucleo }) => nucleo + 1)),
    variables: primera < BYTES_POR_LINEA ? variables : variables.map((una) => ({ ...una, byte: 0 })),
    lista: leidos.map(({ nucleo, clase, nombre }) => ({
      nucleo,
      clase,
      variable: variables.findIndex((variable) => variable.nombre === nombre),
    })),
  };
}
