/** La pinza que coge en la regla lo que se pregunta. */
import type { Tramo } from '#dominio/instrumentos/ins-intervalos/estructuras.ts';
import { CUANTOS } from '#dominio/instrumentos/ins-intervalos/estructuras.ts';
import type { Estado } from '#dominio/instrumentos/ins-intervalos/motor.ts';
import { tramoDe } from '#dominio/instrumentos/ins-intervalos/motor.ts';

export interface Pinza extends Tramo {
  /** Si espera a que se pregunte, si se está moviendo, si coge lo que se ha preguntado o el número que ha cambiado. */
  readonly como: 'espera' | 'elige' | 'preguntado' | 'cambia';
}

const soloEl = (sitio: number): Tramo => tramoDe({ del: sitio, al: sitio });

/** Dónde está. Al empezar espera en lo primero que se va a preguntar. `elegido` es lo que se arrastra y aún no se ha soltado. */
export function pinzaDe({ ultimo, marcado, tareas }: Estado, elegido: Tramo | null): Pinza {
  if (elegido !== null) return { ...elegido, como: 'elige' };
  if (marcado !== null) return { ...soloEl(marcado), como: 'elige' };
  const tarea = ultimo?.tarea ?? tareas[0];
  if (tarea === undefined) return { de: 0, hasta: CUANTOS, como: 'espera' };
  const tramo = tarea.tipo === 'preguntar' ? tramoDe(tarea) : soloEl(tarea.sitio);
  return {
    ...tramo,
    como: ultimo === null ? 'espera' : tarea.tipo === 'preguntar' ? 'preguntado' : 'cambia',
  };
}

/** Lo cerca que hay que poner el dedo de un tirador para cogerlo, en píxeles. */
const ALCANCE = 22;

/**
 * La punta que se queda quieta al arrastrar. Si se ha cogido un tirador, la otra, y si no, el sitio en el que ha bajado el
 * dedo. `columna` cuenta desde el borde izquierdo de la regla, y `lado` es lo que mide una.
 */
export function anclaDe({ de, hasta }: Tramo, columna: number, lado: number): number {
  const lejos = [de + 1, hasta].map((punta) => Math.abs(columna - (punta - 0.5)));
  const [delPrimero = Infinity, delUltimo = Infinity] = lejos;
  if (Math.min(delPrimero, delUltimo) > Math.max(0.5, ALCANCE / lado)) return sitioEn(columna);
  return delPrimero < delUltimo ? hasta : de + 1;
}

/** El sitio que hay en ese punto de la regla. */
export const sitioEn = (columna: number): number => Math.min(CUANTOS, Math.max(1, Math.ceil(columna)));
