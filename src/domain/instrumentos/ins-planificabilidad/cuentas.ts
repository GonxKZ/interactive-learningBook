/** Las tres cuentas que dicen, sin simular nada, si un conjunto de tareas periódicas llega a tiempo. */

/** Una tarea periódica. El plazo de cada trabajo es el momento en que llega el siguiente. */
export interface Pedida {
  readonly nombre: string;
  readonly computo: number;
  readonly periodo: number;
}

export const utilizacion = (tareas: readonly Pedida[]): number =>
  tareas.reduce((suma, { computo, periodo }) => suma + computo / periodo, 0);

/** Por debajo de esto, con prioridades por frecuencia caben siempre (Liu y Layland, teorema 5). */
export const cota = (cuantas: number): number => (cuantas === 0 ? 1 : cuantas * (2 ** (1 / cuantas) - 1));

/** ¿Va antes la primera con prioridades por frecuencia? A igual periodo, la que está antes en la lista. */
export const masFrecuente = (tareas: readonly Pedida[], una: number, otra: number): boolean => {
  const suyo = tareas[una]?.periodo ?? Infinity;
  const ajeno = tareas[otra]?.periodo ?? Infinity;
  return suyo === ajeno ? una < otra : suyo < ajeno;
};

export interface Respuesta {
  /** Los valores por los que pasa la cuenta. El último es el tiempo de respuesta, si cabe. */
  readonly pasos: readonly number[];
  readonly cabe: boolean;
}

/**
 * Cuánto tarda una tarea en el peor caso, cuando todas llegan a la vez. Se parte de lo que necesita ella y se
 * suma lo que le quitan las más urgentes en ese rato, hasta que la cuenta deja de crecer o se pasa del plazo.
 */
export function tiempoDeRespuesta(tareas: readonly Pedida[], cual: number): Respuesta {
  const tarea = tareas[cual];
  if (tarea === undefined) return { pasos: [], cabe: true };
  const pasos = [tarea.computo];
  let ultimo = tarea.computo;
  while (ultimo <= tarea.periodo) {
    const nuevo = loQueQuitan(tareas, cual, ultimo).reduce((suma, { ms }) => suma + ms, tarea.computo);
    if (nuevo === ultimo) return { pasos, cabe: true };
    pasos.push(nuevo);
    ultimo = nuevo;
  }
  return { pasos, cabe: false };
}

export interface Quita {
  readonly tarea: number;
  readonly veces: number;
  readonly ms: number;
}

/** Lo que le quitan a una tarea las más urgentes en un rato, si todas llegan al empezar. */
export const loQueQuitan = (tareas: readonly Pedida[], cual: number, rato: number): readonly Quita[] =>
  tareas.flatMap(({ computo, periodo }, tarea) => {
    if (!masFrecuente(tareas, tarea, cual)) return [];
    const veces = Math.ceil(rato / periodo);
    return [{ tarea, veces, ms: veces * computo }];
  });

const divisor = (a: number, b: number): number => (b === 0 ? a : divisor(b, a % b));

/** Lo que tardan todas en volver a llegar a la vez. Desde ahí se repite todo. */
export const hiperperiodo = (tareas: readonly Pedida[]): number =>
  tareas.reduce((hasta, { periodo }) => (hasta / divisor(hasta, periodo)) * periodo, 1);
