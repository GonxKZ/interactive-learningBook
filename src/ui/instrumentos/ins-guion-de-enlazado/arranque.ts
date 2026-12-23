/** Las tres cosas que hace el arranque del capítulo, y por cuál va. */
import type { Estado, Fase } from '#dominio/instrumentos/ins-guion-de-enlazado/estado.ts';

export type ComoVa = 'pendiente' | 'acaba de hacerlo' | 'hecho' | 'se para aquí';
export interface Tarea {
  readonly verbo: string;
  readonly que: string;
  readonly va: ComoVa;
}

const TAREAS = [
  { verbo: 'copia', que: 'datos_en_flash → datos_inicio' },
  { verbo: 'borra', que: 'de ceros_inicio a ceros_fin' },
  { verbo: 'llama', que: 'a main' },
] as const;

const HECHAS: Partial<Readonly<Record<Fase['tipo'], number>>> = { copiada: 1, borrada: 2, 'en-marcha': 3 };
const DONDE_SE_PARA: Readonly<Record<string, number>> = { copia: 0, ceros: 1, pila: 2 };

export function tareasDe({ fase }: Estado): readonly Tarea[] {
  const parada = fase.tipo === 'perdido' ? DONDE_SE_PARA[fase.fallo.clase] : undefined;
  const hechas = parada ?? HECHAS[fase.tipo] ?? 0;
  return TAREAS.map((tarea, i): Tarea => {
    if (i === parada) return { ...tarea, va: 'se para aquí' };
    if (i >= hechas) return { ...tarea, va: 'pendiente' };
    return { ...tarea, va: parada === undefined && i === hechas - 1 ? 'acaba de hacerlo' : 'hecho' };
  });
}
