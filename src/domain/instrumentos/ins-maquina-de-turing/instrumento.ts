/** Una máquina de Turing en marcha. Dos escenas, la primera que puso Turing de ejemplo y la que suma uno. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { ceroUno, sumarUno } from './catalogo.ts';
import type { Ejecucion, Maquina } from './maquina.ts';
import type { Accion, Suceso } from './motor.ts';
import { motor } from './motor.ts';

/** La máquina que suma uno al número que ha escrito el lector. */
export const ajustarNumero = (numero: string): Maquina | { readonly error: string } =>
  /^\d{1,12}$/u.test(numero) ? sumarUno(numero) : { error: 'Escribe un número de 1 a 12 cifras.' };

export const mesaDeTuring: Mesa<Maquina, Ejecucion, Accion, Suceso> = {
  ficha: {
    id: 'ins-maquina-de-turing',
    titulo: 'Una máquina de Turing en marcha',
    resumen: 'Una cinta, una cabeza que ve una sola casilla y una tabla que dice qué hacer.',
    representa: [
      'En cada paso lee una casilla, escribe en ella, se mueve a la de al lado y cambia de estado, según la fila que toca.',
      'Se para si se lo manda una fila o si no encuentra ninguna para lo que ve.',
    ],
    omite: [
      'Turing dejaba que una fila hiciera varias cosas seguidas. Aquí cada fila hace una de cada, y a cambio algunas máquinas necesitan más filas.',
      'Se dibuja el trozo de cinta que rodea a la cabeza. La de verdad no se acaba por ningún lado.',
    ],
    fuentes: [
      { recurso: 'turing-1936-computable-numbers', lugar: '§1 a §3, pp. 231 a 235' },
      { recurso: 'erickson-2018-turing-machines', lugar: '§6.4, p. 5' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'cero-uno',
      titulo: 'La primera máquina de Turing',
      invitacion:
        'Sigue la tabla con el dedo antes de cada paso. Fíjate en qué casillas escribe y en cuáles pasa de largo.',
      configuracion: ceroUno,
      horizonte: 24,
      fotogramas: [0, 1, 4, 8],
    },
    {
      id: 'sumar-uno',
      titulo: 'Sumar uno a un número',
      invitacion: 'Mira qué hace con los nueves. Después escribe otro número en la cinta y vuelve a empezar.',
      configuracion: sumarUno('1299'),
      horizonte: 20,
      fotogramas: [0, 1, 3],
    },
  ],
};

export default registrar(mesaDeTuring);
