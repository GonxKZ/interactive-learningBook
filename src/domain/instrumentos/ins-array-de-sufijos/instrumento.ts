import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

/** Las respuestas de la predicción, por cuántas filas hay que mirar. */
const CUANTAS = [2, 4, 6, 11] as const;

export const mesaDeLosFinales: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-array-de-sufijos',
    titulo: 'Todos los finales, en orden',
    resumen:
      'Los finales de un texto corto, ordenados como en un diccionario, y la búsqueda que encuentra los que empiezan por un patrón.',
    representa: [
      'Los que empiezan por el patrón están seguidos, y basta con encontrar el primero y el último.',
      'Se miran las mismas filas que mira `equal_range` en la función del capítulo, y en el mismo orden.',
      'El array guarda números. Las letras se leen en el texto, y cada fila cae en un sitio que está lejos del anterior.',
    ],
    omite: [
      'Cada fila se cuenta como una comparación. `equal_range` a veces necesita dos para saber si va antes, va después o empieza igual.',
      'Los finales están ya ordenados. Cómo se ordenan deprisa los de un texto largo se cuenta después en el capítulo.',
    ],
    fuentes: [
      { recurso: 'mit-6851-lec16', lugar: '§4.1, p. 7' },
      { recurso: 'jhu-langmead-2015-sa', lugar: 'p. 3' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'cuantas-veces',
      titulo: 'Cuántas veces sale «bra»',
      invitacion:
        'Son los once finales de «abracadabra», en orden alfabético, cada uno con el sitio del texto en el que empieza. Mira qué filas se descartan cada vez, y arriba, los saltos que da la lectura.',
      configuracion: { texto: 'abracadabra', patron: 'bra' },
      horizonte: 6,
      fotogramas: [0, 1, 3, 6],
      prediccion: {
        pregunta: '¿Cuántas filas de las once hay que mirar para saber cuántas veces está «bra»?',
        opciones: ['Dos', 'Cuatro', 'Seis', 'Las once'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => CUANTAS.findIndex((cuantas) => cuantas === estado.miradas.length),
        explicacion: ([{ estado }]) =>
          `Se miran ${estado.miradas.length}. La primera ya empieza por «${estado.patron}», pero puede haber más encima y debajo, y para saberlo hacen falta otras dos búsquedas. Con once letras, cada una mira tres filas como mucho. Con el doble serían cuatro.`,
      },
    },
    {
      id: 'libre',
      titulo: 'Escribe tú el texto y el patrón',
      invitacion:
        'Empieza con el texto del capítulo. Prueba con uno en el que se repita mucho una letra, y con un patrón que no esté.',
      configuracion: { texto: 'patata', patron: 'ta' },
      horizonte: 8,
      fotogramas: [0, 3],
    },
  ],
};

export default registrar(mesaDeLosFinales);
