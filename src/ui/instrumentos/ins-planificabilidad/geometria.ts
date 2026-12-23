/** Dónde va cada cosa en el dibujo de las tareas periódicas. Todo en milisegundos. */
import { ratosDe, trabajosDe } from '#dominio/instrumentos/ins-planificabilidad/historia.ts';
import {
  iniciar,
  plazoDe,
  reducir,
  siguiente,
} from '#dominio/instrumentos/ins-planificabilidad/simulacion.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-planificabilidad/simulacion.ts';
import { escalaPara } from '../linea-de-tiempo/tiempo.ts';
import type { Escala, Historia, Trecho } from '../linea-de-tiempo/tiempo.ts';

/** Los saltos de la cuenta de la respuesta: cada uno empieza donde acabó el anterior. */
export const saltosDe = (pasos: readonly number[]): readonly Trecho[] =>
  pasos.map((hasta, lugar) => ({ desde: pasos[lugar - 1] ?? 0, hasta }));

/** La historia en cada uno de sus momentos: el último rato tiene menos sitio que cuando ya hay otro detrás. */
const momentosDe = (configuracion: Configuracion, pasos: number): readonly Estado[] => {
  const momentos = [iniciar(configuracion)];
  for (let estado = momentos[0]; estado !== undefined && momentos.length <= pasos;) {
    const accion = siguiente(estado);
    if (accion === null) break;
    ({ estado } = reducir(estado, accion));
    momentos.push(estado);
  }
  return momentos;
};

/** Hasta dónde llega el papel: hasta el último plazo que hay a la vista. */
export const hastaDonde = ({ tareas, ahora }: Estado, ventana: number): number =>
  Math.max(ventana, ahora, ...tareas.map(plazoDe));

/** Lo que se toca con el dedo en cada renglón: los trabajos, de que llegan a que vencen. */
const renglonesDe = (estado: Estado): readonly Historia[] =>
  estado.tareas.map((_, cual) => ({
    trozos: trabajosDe(estado, cual).map(({ llego, plazo }) => ({ desde: llego, hasta: plazo })),
    hasta: hastaDonde(estado, 0),
  }));

/** Los píxeles del rato más corto. Con menos no se distingue de su contorno. */
const LO_QUE_SE_VE = 5;

export function escalaDe(configuraciones: readonly Configuracion[], pasos: number): Escala {
  const momentos = configuraciones.flatMap((configuracion) => momentosDe(configuracion, pasos));
  const ratos = momentos.flatMap(ratosDe).map(({ desde, hasta }) => hasta - desde);
  return escalaPara(momentos.flatMap(renglonesDe), LO_QUE_SE_VE / Math.min(LO_QUE_SE_VE, ...ratos));
}

/** Cuánto mide la regla de la cuenta: hasta el 100 % o hasta lo que piden, si es más. */
export const largoDeLaRegla = (uso: number): number => Math.max(1, uso);
