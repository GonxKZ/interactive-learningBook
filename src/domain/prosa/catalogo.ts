/** Todas las reglas de la revisión de estilo, en el orden en que las presenta la guía. */
import { CONSTRUCCIONES } from './construcciones.ts';
import { REGLAS_DE_EXCEPCIONES } from './excepciones.ts';
import { FORMULAS } from './formulas.ts';
import type { Descripcion, Regla } from './regla.ts';

export const REGLAS: readonly Regla[] = [...FORMULAS, ...CONSTRUCCIONES];

export const DESCRIPCIONES: readonly Descripcion[] = [...REGLAS, ...REGLAS_DE_EXCEPCIONES];
