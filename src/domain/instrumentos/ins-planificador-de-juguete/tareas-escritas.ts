/** Las tareas tal como las escribe quien lee, una por renglón: «motor 1 cada 5, prioridad 2». */
import type { TareaPedida } from './planificador.ts';
import { literal } from '#dominio/texto/marcado.ts';

export const COMO_MUCHO = 3;
const LETRAS = 9;
const PERIODOS = { desde: 2, hasta: 100 } as const;
const EJEMPLO = 'motor 1 cada 5, prioridad 2';

export const escribirTareas = (tareas: readonly TareaPedida[]): string =>
  tareas
    .map(({ nombre, prioridad, ritmo }) => {
      const cuanto = ritmo === null ? 'siempre' : `${ritmo.trabajo} cada ${ritmo.periodo}`;
      return `${nombre} ${cuanto}, prioridad ${prioridad}`;
    })
    .join('\n');

type Leida = { readonly tarea: TareaPedida } | { readonly error: string };

function leerTarea(renglon: string): Leida {
  const [, nombre, cuanto, trabajo, periodo, prioridad] =
    /^(\p{L}[\p{L}\d]*) (siempre|(\d+)(?: ?ms)? cada (\d+)(?: ?ms)?) ?,? ?prioridad (\d)$/u.exec(renglon) ??
    [];
  if (nombre === undefined) {
    return {
      error: `No entiendo «${literal(renglon)}». Escríbelo así: ${EJEMPLO}. O así: calcula siempre, prioridad 1.`,
    };
  }
  if (nombre.length > LETRAS) {
    return { error: `«${literal(nombre)}» no cabe en el dibujo. Usa ${LETRAS} letras o menos.` };
  }
  const con = { nombre, prioridad: Number(prioridad) };
  if (cuanto === 'siempre') return { tarea: { ...con, ritmo: null } };
  const ritmo = { trabajo: Number(trabajo), periodo: Number(periodo) };
  if (ritmo.periodo < PERIODOS.desde || ritmo.periodo > PERIODOS.hasta) {
    return {
      error: `A «${literal(nombre)}» le puede tocar trabajar cada ${PERIODOS.desde} ms como poco y cada ${PERIODOS.hasta} como mucho.`,
    };
  }
  if (ritmo.trabajo === 0 || ritmo.trabajo > PERIODOS.hasta) {
    return { error: `«${literal(nombre)}» puede necesitar de 1 a ${PERIODOS.hasta} ms cada vez.` };
  }
  return { tarea: { ...con, ritmo } };
}

/** Las tareas escritas, o qué hay que corregir. */
export function leerTareas(escrito: string): readonly TareaPedida[] | { readonly error: string } {
  const renglones = escrito
    .split('\n')
    .map((renglon) => renglon.trim().replaceAll(/\s+/gu, ' '))
    .filter((renglon) => renglon !== '');
  if (renglones.length === 0) return { error: `Escribe al menos una tarea, como ${EJEMPLO}.` };
  if (renglones.length > COMO_MUCHO) return { error: `Caben ${COMO_MUCHO} tareas como mucho.` };
  const tareas: TareaPedida[] = [];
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
