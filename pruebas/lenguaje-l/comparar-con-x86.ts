/**
 * Comprueba que los programas de L hacen lo mismo con el generador de x86-64 del libro que en el intérprete,
 * sin optimizar y con todos los pases.
 *
 *   node pruebas/lenguaje-l/comparar-con-x86.ts [cuántos] [semilla]
 *
 * Solo funciona en Linux con un procesador x86-64.
 */
import { NOMBRES_DE_PASES, type NombreDePase } from '../../src/domain/lenguaje-l/intermedio/index.ts';
import { comparar, type Comparacion } from './comparador.ts';
import { EVIDENCIA_DE_X86, enEnsamblador, huellaDeX86 } from './evidencia-de-x86.ts';

const con = (nombre: string, pases: readonly NombreDePase[]): Comparacion['maneras'][number] => [
  nombre,
  (programa) => ({ archivo: 'programa.s', texto: enEnsamblador(programa, pases), opciones: [] }),
];

comparar({
  evidencia: EVIDENCIA_DE_X86,
  huella: huellaDeX86,
  maneras: [con('ningún pase', []), con('todos los pases', NOMBRES_DE_PASES)],
});
