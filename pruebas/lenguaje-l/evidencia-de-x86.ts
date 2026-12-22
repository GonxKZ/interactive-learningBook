/** Lo que comparten el guion que compara el generador de x86-64 con el intérprete y la prueba que lo vigila. */
import type { ProgramaComprobado } from '../../src/domain/lenguaje-l/analisis.ts';
import {
  NOMBRES_DE_PASES,
  bajar,
  enSsa,
  escribirModuloX86,
  generarX86,
  optimizar,
  type NombreDePase,
} from '../../src/domain/lenguaje-l/intermedio/index.ts';
import { huellaDe } from './evidencia-de-llvm.ts';

export const EVIDENCIA_DE_X86 = 'pruebas/lenguaje-l/comparacion-con-x86.json';

export const enEnsamblador = (programa: ProgramaComprobado, pases: readonly NombreDePase[]): string =>
  `${escribirModuloX86(generarX86(programa, optimizar(enSsa(bajar(programa)), pases)))}\n`;

/** Cambia si cambia el ensamblador de alguno de los programas de muestra o el anfitrión. */
export const huellaDeX86 = (): string =>
  huellaDe('', (programa) => `${enEnsamblador(programa, [])}${enEnsamblador(programa, NOMBRES_DE_PASES)}`);
