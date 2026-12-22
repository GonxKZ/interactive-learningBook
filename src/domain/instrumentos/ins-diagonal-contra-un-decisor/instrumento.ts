/** Decisores de la parada que existen, puestos a prueba. El primero contra su contraria, y el de los mil pasos. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Decisor } from './decisores.ts';
import { contrariaDe } from './decisores.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { motor, PASOS } from './motor.ts';

const deMilPasos: Decisor = { tipo: 'limite', pasos: 1000 };

export const mesaDeLaDiagonal: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-diagonal-contra-un-decisor',
    titulo: 'Un decisor contra quien le lleva la contraria',
    resumen: 'Decisores que existen, programas que los ponen en un aprieto y lo que ocurre al ejecutarlos.',
    representa: [
      'Cada decisor contesta con su método, y lo que contesta depende solo de eso.',
      'La contraria llama al decisor, espera a que conteste y hace lo opuesto. Los pasos que gasta el decisor cuentan también para ella.',
    ],
    omite: [
      'Los pasos se cuentan de uno en uno, sin decir qué instrucción es cada uno. Un ordenador daría otros números y el mismo veredicto.',
      'En `cuenta` y en `sin_fin` los números no tienen tope. Los de C sí, y al llegar a él la cuenta se repetiría o dejaría de valer.',
    ],
    fuentes: [
      { recurso: 'turing-1936-computable-numbers', lugar: '§8, pp. 246 y 247' },
      { recurso: 'erickson-2018-undecidable', lugar: '§7.5 a §7.9, pp. 5 a 9' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'elige-decisor',
      titulo: 'El decisor y su contraria',
      invitacion:
        'Elige un decisor y mira qué contesta sobre su contraria. Después compáralo con lo que hace al ejecutarla.',
      configuracion: { decisor: deMilPasos, programa: contrariaDe(deMilPasos) },
      horizonte: PASOS,
      fotogramas: [0, PASOS],
    },
    {
      id: 'mil-pasos',
      titulo: 'Engaña al decisor',
      invitacion:
        'Cambia el programa hasta que el decisor se equivoque. Este cuenta hasta diez y no lo engaña.',
      configuracion: { decisor: deMilPasos, programa: { tipo: 'cuenta', hasta: 10 } },
      horizonte: PASOS,
      fotogramas: [0, PASOS],
    },
  ],
};

export default registrar(mesaDeLaDiagonal);
