/**
 * Lo que el dispositivo recuerda de un ejercicio: la respuesta que el lector escribió antes de mirar la
 * solución y si, después de mirarla, dijo que la tenía.
 */
import type { Marca } from './progreso.ts';

export interface LoHecho {
  /** Lo que escribió, o vacío. */
  readonly respuesta: string;
  /** `null` si aún no lo ha dicho. */
  readonly resuelto: boolean | null;
}

/** Dos respuestas escritas sin que una supiera de la otra: quedan las dos, la nueva detrás. */
export const juntar = (antes: string, nueva: string): string =>
  nueva.includes(antes.trim()) ? nueva : `${antes}\n\n${nueva}`;

export function loQueHizo(marcas: readonly Marca[], elemento: `ejercicio:${string}`): LoHecho {
  let hecho: LoHecho = { respuesta: '', resuelto: null };
  for (const marca of marcas) {
    if (marca.elemento !== elemento) continue;
    if (marca.clase === 'nota') hecho = { ...hecho, respuesta: marca.texto };
    if (marca.clase === 'ejercicio') hecho = { ...hecho, resuelto: marca.resuelto };
  }
  return hecho;
}
