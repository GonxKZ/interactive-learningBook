/** Dónde va cada cosa en el dibujo del planificador: en qué varilla cada tarea y en qué sitio de ella su cuenta. */
import { ratosDe } from '#dominio/instrumentos/ins-planificador-de-juguete/historia.ts';
import {
  iniciar,
  reducir,
  siguiente,
} from '#dominio/instrumentos/ins-planificador-de-juguete/planificador.ts';
import type {
  Configuracion,
  Estado,
} from '#dominio/instrumentos/ins-planificador-de-juguete/planificador.ts';
import { escalaPara, VUELO } from '../linea-de-tiempo/tiempo.ts';
import type { Escala } from '../linea-de-tiempo/tiempo.ts';

/**
 * Las tareas, de la varilla de arriba a la de abajo. Con prioridades va arriba la más urgente, y así entra siempre la
 * cuenta que está más alta en la lista. Un superbucle no las mira: van en el orden en que las llama.
 */
export function varillas({ politica, tareas }: Pick<Estado, 'politica' | 'tareas'>): readonly number[] {
  const orden = tareas.map((_, tarea) => tarea);
  if (politica === 'superbucle') return orden;
  return orden.toSorted((una, otra) => (tareas[otra]?.prioridad ?? 0) - (tareas[una]?.prioridad ?? 0));
}

/** Dónde está el centro de cada columna, en partes del ancho de la varilla. */
export const CENTROS = { bloqueada: 21, lista: 56, 'en-ejecucion': 85 } as const;
/** Las apartadas esperan fuera de su varilla, de derecha a izquierda. */
const SEPARADAS = 1.875;

export interface SitioDeCuenta {
  readonly x: string;
  /** Lo que baja de su varilla. Solo sale de ella para ir a la bandeja, que está debajo de la última. */
  readonly y: string;
}

export function sitioDeLaCuenta(estado: Estado, tarea: number): SitioDeCuenta {
  const orden = varillas(estado);
  const suyo = estado.tareas[tarea]?.estado ?? 'lista';
  if (suyo !== 'suspendida') return { x: `${CENTROS[suyo]}%`, y: '0px' };
  const lugar = orden.indexOf(tarea);
  const detras = orden.slice(lugar + 1).filter((otra) => estado.tareas[otra]?.estado === 'suspendida').length;
  const porDebajo = orden.length - 1 - lugar;
  return {
    x: `calc(100% - ${1 + detras * SEPARADAS}rem)`,
    y: `calc(${porDebajo} * var(--varilla) + var(--baja))`,
  };
}

/**
 * En qué parte del paso empieza a moverse una cuenta. Si el paso deja correr el reloj, se mueve al final, que es
 * cuando acaba el trabajo o llega el tic. Si solo reparte, se mueve desde el principio.
 */
export const cuandoSale = (
  anterior: Pick<Estado, 'ahora'> | null,
  { ahora }: Pick<Estado, 'ahora'>,
): number => (anterior !== null && anterior.ahora < ahora ? 1 - 2 * VUELO : 0);

/** Lo que se le ha escrito a una tarea al lado de su nombre. */
export function loQueLeQueda({ estado, queda }: Estado['tareas'][number]): string {
  if (queda === null) return 'sin fin';
  if (estado === 'bloqueada') return `luego, ${queda}`;
  return queda === 1 ? 'falta 1' : `faltan ${queda}`;
}

/** La historia como queda después de unos cuantos pasos. */
function alFinal(configuracion: Configuracion, pasos: number): Estado {
  let estado = iniciar(configuracion);
  for (let paso = 0; paso < pasos; paso += 1) {
    const accion = siguiente(estado);
    if (accion === null) break;
    ({ estado } = reducir(estado, accion));
  }
  return estado;
}

/** Los píxeles del rato más corto. Con menos no se distingue de su contorno. */
const LO_QUE_SE_VE = 5;

export function escalaDe(configuraciones: readonly Configuracion[], pasos: number): Escala {
  const finales = configuraciones.map((configuracion) => alFinal(configuracion, pasos));
  const ratos = finales
    .flatMap((estado) => estado.tareas.flatMap((_, tarea) => ratosDe(estado, tarea)))
    .map(({ desde, hasta }) => hasta - desde);
  return escalaPara(
    finales.map(({ ahora }) => ({ trozos: [], hasta: ahora })),
    LO_QUE_SE_VE / Math.min(LO_QUE_SE_VE, ...ratos),
  );
}
