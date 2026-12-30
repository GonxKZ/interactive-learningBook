/**
 * Lo que va en filas y no cabe entero se corre dentro de su sitio, de fila en fila. Arriba queda siempre el principio de
 * una, y así no hay ninguna a medias por donde se empieza a leer.
 */
import type { RefObject } from 'react';
import { useEfectoDeDibujo } from '#ui/laboratorio/Lienzos.tsx';

interface Tramo {
  readonly desde: number;
  readonly hasta: number;
}

/** Por qué fila empieza lo que se ve, para que se vea entero lo que hace falta. Delante van las que quepan. */
export const primeraALaVista = (filas: readonly number[], { desde, hasta }: Tramo, cabe: number): number =>
  filas.find((fila) => fila === desde || hasta - fila <= cabe) ?? desde;

/** Corre las filas hasta el que hace falta, de los que salen con `de`. Solo se mueve cuando cambian él o el paso. */
export function useFilaALaVista(
  marco: RefObject<HTMLElement | null>,
  de: string,
  cual: number,
  paso: unknown,
): void {
  useEfectoDeDibujo(() => {
    const todos = [...(marco.current?.querySelectorAll<HTMLElement>(de) ?? [])];
    const suyo = todos[cual];
    if (marco.current === null || suyo === undefined) return;
    const filas = todos.map(({ offsetTop }) => offsetTop);
    // Lo que hay por encima de la primera es el margen para los contornos, y se queda a la vista.
    const [margen = 0] = filas;
    const suya = { desde: suyo.offsetTop, hasta: suyo.offsetTop + suyo.offsetHeight };
    marco.current.scrollTop = primeraALaVista(filas, suya, marco.current.clientHeight - 2 * margen) - margen;
  }, [marco, de, cual, paso]);
}
