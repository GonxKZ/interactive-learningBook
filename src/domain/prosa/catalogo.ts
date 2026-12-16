/** Todas las reglas de la revisión de estilo, en el orden en que las presenta la guía. */
import { CONSTRUCCIONES } from './construcciones.ts';
import { REGLAS_DE_EXCEPCIONES } from './excepciones.ts';
import { FORMULAS } from './formulas.ts';
import { JERGA } from './jerga.ts';
import type { Descripcion, Regla } from './regla.ts';
import { TIPOGRAFIA } from './tipografia.ts';
import { VOCABULARIO } from './vocabulario.ts';

export const REGLAS: readonly Regla[] = [
  ...FORMULAS,
  ...CONSTRUCCIONES,
  ...VOCABULARIO,
  ...TIPOGRAFIA,
  ...JERGA,
];

export const DESCRIPCIONES: readonly Descripcion[] = [...REGLAS, ...REGLAS_DE_EXCEPCIONES];
