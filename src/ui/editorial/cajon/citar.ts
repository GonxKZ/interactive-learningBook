/** Cómo se nombra una obra para citarla fuera del libro. */
import type { Recurso } from '#dominio/catalogo/recurso.ts';

/** «y» pasa a «e» ante el sonido i: «Köppe e ISO», «Ana e Hilda», pero «Ana y Hierro». */
const conjuncion = (siguiente: string): string => (/^h?[ií](?![aeiouáéíóú])/iu.test(siguiente) ? 'e' : 'y');

/** «A», «A y B», «A, B y C». */
export function enumerar(partes: readonly string[]): string {
  const ultima = partes.at(-1);
  if (ultima === undefined) return '';
  if (partes.length === 1) return ultima;
  return `${partes.slice(0, -1).join(', ')} ${conjuncion(ultima)} ${ultima}`;
}

export interface Cita {
  /** Hasta el título. Detrás va, si se conoce, el lugar exacto: «, §6.2.4». */
  readonly antes: string;
  readonly despues: string;
}

export function citaDe({ autores, anio, anioOriginal, titulo, url }: Recurso): Cita {
  const fecha = anioOriginal === anio ? String(anio) : `${anio}; primera edición, ${anioOriginal}`;
  return { antes: `${enumerar(autores)} (${fecha}). ${titulo}`, despues: `. ${url}` };
}
