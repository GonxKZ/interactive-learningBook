/** Las tareas tal como las escribe quien lee, una por renglón: «motor 1 cada 5». */
import type { Pedida } from './cuentas.ts';
import { literal } from '#dominio/texto/marcado.ts';

export const COMO_MUCHO = 4;
const LETRAS = 9;
const PERIODOS = { desde: 2, hasta: 100 } as const;

export const escribirTareas = (tareas: readonly Pedida[]): string =>
  tareas.map(({ nombre, computo, periodo }) => `${nombre} ${computo} cada ${periodo}`).join('\n');

type Leida = { readonly tarea: Pedida } | { readonly error: string };

function leerTarea(renglon: string): Leida {
  const [, nombre, necesita, cada] =
    /^(\p{L}[\p{L}\d]*)\s+(\d+)(?:\s*ms)?\s+cada\s+(\d+)(?:\s*ms)?$/u.exec(renglon) ?? [];
  if (nombre === undefined)
    return { error: `No entiendo «${literal(renglon)}». Escríbelo así: motor 1 cada 5.` };
  const [computo, periodo] = [Number(necesita), Number(cada)];
  if (nombre.length > LETRAS)
    return { error: `«${literal(nombre)}» no cabe en el dibujo. Usa ${LETRAS} letras o menos.` };
  if (periodo < PERIODOS.desde || periodo > PERIODOS.hasta) {
    return {
      error: `A «${literal(nombre)}» le puede llegar trabajo cada ${PERIODOS.desde} ms como poco y cada ${PERIODOS.hasta} como mucho.`,
    };
  }
  if (computo === 0) return { error: `«${literal(nombre)}» tiene que necesitar algún milisegundo.` };
  if (computo > periodo) {
    return {
      error: `«${literal(nombre)}» necesita ${computo} ms y le llega trabajo cada ${periodo}. No le da tiempo ni estando sola.`,
    };
  }
  return { tarea: { nombre, computo, periodo } };
}

/** Las tareas escritas, o qué hay que corregir. */
export function leerTareas(escrito: string): readonly Pedida[] | { readonly error: string } {
  const renglones = escrito
    .split('\n')
    .map((renglon) => renglon.trim().replaceAll(/\s+/gu, ' '))
    .filter((renglon) => renglon !== '');
  if (renglones.length === 0) return { error: 'Escribe al menos una tarea, como motor 1 cada 5.' };
  if (renglones.length > COMO_MUCHO) return { error: `Caben ${COMO_MUCHO} tareas como mucho.` };
  const tareas: Pedida[] = [];
  for (const renglon of renglones) {
    const leida = leerTarea(renglon);
    if ('error' in leida) return leida;
    const { tarea } = leida;
    if (tareas.some(({ nombre }) => nombre === tarea.nombre)) {
      return { error: `Hay dos tareas que se llaman «${literal(tarea.nombre)}».` };
    }
    tareas.push(tarea);
  }
  return tareas;
}
