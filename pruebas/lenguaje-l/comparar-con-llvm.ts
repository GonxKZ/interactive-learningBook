/**
 * Comprueba que los programas de L hacen lo mismo compilados con LLVM que en el intérprete.
 *
 *   node pruebas/lenguaje-l/comparar-con-llvm.ts [cuántos] [semilla]
 */
import { PRELUDIO_DE_IR, emitirIr, escribirModuloDeIr } from '../../src/domain/lenguaje-l/index.ts';
import { comparar, type Comparacion } from './comparador.ts';
import { EVIDENCIA, huellaDelEmisor } from './evidencia-de-llvm.ts';

const con = (optimizacion: string): Comparacion['maneras'][number] => [
  optimizacion,
  (programa) => ({
    archivo: 'programa.ll',
    texto: `${PRELUDIO_DE_IR}\n\n${escribirModuloDeIr(emitirIr(programa))}\n`,
    opciones: [optimizacion],
  }),
];

comparar({ evidencia: EVIDENCIA, huella: huellaDelEmisor, maneras: [con('-O2'), con('-O0')] });
