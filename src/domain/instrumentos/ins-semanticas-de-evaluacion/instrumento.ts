import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '../../laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '../../texto/numeros.ts';
import { motor, SEMANTICAS } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const ficha: FichaDeMesa = {
  id: 'ins-semanticas-de-evaluacion',
  titulo: 'Las cuatro semánticas, a la vez',
  resumen:
    'La misma llamada con cada una de las cuatro semánticas de evaluación de C++26, y lo que sale por la terminal en cada caso.',
  representa: [
    'Qué se hace con una precondición falsa en *ignore*, *observe*, *enforce* y *quick-enforce*: si se mira, si se llama al manejador y si el programa sigue.',
    'Que si la condición se cumple las cuatro hacen lo mismo.',
    'Que un manejador que lanza una excepción no vuelve, y entonces ni *enforce* acaba el programa.',
  ],
  omite: [
    'Los compiladores de este libro. Ni GCC 15.2 ni Clang 21.1 admiten esta sintaxis, y GCC 16 sí. El camino de cada una es el del esquema en C++ del capítulo.',
    'La postcondición y el `contract_assert`, que siguen las mismas cuatro reglas en otro sitio.',
    'Que la condición se puede mirar más de una vez, o ninguna si se sabe el resultado sin ejecutarla.',
    'Una condición que lanza mientras se calcula. Cuenta como que no se cumple.',
  ],
  fuentes: [
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§6.11.2' },
    { recurso: '08-paper-2025-berne-p2900r14-contracts', lugar: '§3.5.10 y §3.6.6' },
  ],
};

/** En cuántas de las cuatro se ha hecho la resta. */
const cuantasRestan = ({ caminos }: Estado): number =>
  SEMANTICAS.filter((una) => caminos[una].includes('cuerpo')).length;

export const insSemanticasDeEvaluacion: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor,
  escenarios: [
    {
      id: 'pide-de-mas',
      titulo: 'Pedir 300 con un saldo de 100',
      invitacion:
        'La misma línea en cuatro programas compilados de distinta manera. Avanza y mira cuál se queda por el camino y cuál escribe un número que no debería.',
      configuracion: { saldo: 100, gasto: 300, manejador: 'avisa' },
      horizonte: 20,
      fotogramas: [0, 2, 4],
      prediccion: {
        pregunta: '¿En cuántas de las cuatro se llega a hacer la resta?',
        opciones: ['En ninguna', 'En una', 'En dos', 'En las cuatro'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => Math.min(cuantasRestan(estado), 3),
        explicacion: ([{ estado }]) =>
          `En *ignore*, porque nadie mira, y en *observe*, porque se avisa y se sigue. Las dos escriben que quedan ${numeroEscrito(estado.saldo - estado.gasto)}.`,
      },
    },
    {
      id: 'pide-poco',
      titulo: 'Cuando la condición se cumple',
      invitacion:
        'A la izquierda se piden 300 y a la derecha 30, con el mismo saldo. Mira en cuál de las dos importa la semántica.',
      configuracion: { saldo: 100, gasto: 300, manejador: 'avisa' },
      comparar: {
        rotulos: ['Se piden 300', 'Se piden 30'],
        configuracion: { saldo: 100, gasto: 30, manejador: 'avisa' },
      },
      horizonte: 4,
      fotogramas: [0, 2, 4],
    },
    {
      id: 'lanza',
      titulo: 'Un manejador que no vuelve',
      invitacion:
        'El manejador lanza una excepción en lugar de volver, y quien ha llamado la atrapa. Fíjate en lo que hace ahora *enforce*.',
      configuracion: { saldo: 100, gasto: 300, manejador: 'lanza' },
      horizonte: 20,
      fotogramas: [0, 3, 4],
    },
  ],
};

export default registrar(insSemanticasDeEvaluacion);
