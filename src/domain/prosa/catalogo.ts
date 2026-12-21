/** Todas las reglas de la revisión de estilo, en el orden en que las presenta la guía. */
import { CONSTRUCCIONES } from './construcciones.ts';
import { REGLAS_DE_EXCEPCIONES } from './excepciones.ts';
import { FIGURAS } from './figuras.ts';
import { FORMULAS } from './formulas.ts';
import { JERGA } from './jerga.ts';
import { NUMEROS } from './numeros.ts';
import { PALABRAS_DEL_LIBRO } from './palabras-del-libro.ts';
import type { Descripcion, Regla } from './regla.ts';
import { RITMO } from './ritmo.ts';
import { TIPOGRAFIA } from './tipografia.ts';
import { TITULOS } from './titulos.ts';
import { VOCABULARIO } from './vocabulario.ts';

export const REGLAS: readonly Regla[] = [
  ...FORMULAS,
  ...CONSTRUCCIONES,
  ...FIGURAS,
  ...VOCABULARIO,
  ...PALABRAS_DEL_LIBRO,
  ...TIPOGRAFIA,
  ...NUMEROS,
  ...TITULOS,
  ...RITMO,
  ...JERGA,
];

export const DESCRIPCIONES: readonly Descripcion[] = [...REGLAS, ...REGLAS_DE_EXCEPCIONES];
