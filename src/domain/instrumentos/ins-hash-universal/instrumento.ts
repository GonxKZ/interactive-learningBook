import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { cuantasChocan, FUNCIONES, PRIMO } from './familia.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

/** Con cuántas de las que solo suman choca cada pareja que se ha probado. */
const soloSumando = ({ probadas }: Estado): readonly number[] =>
  probadas.map((pareja) => cuantasChocan(pareja, [1]));

export const mesaDeLaFamilia: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-hash-universal',
    titulo: 'Todas las funciones a la vez',
    resumen:
      'Un tablero con las 42 funciones ((a·k + b) mod 7) mod 3. En cada una se ve a qué casillas van dos claves y si chocan.',
    representa: [
      'Hay una función por cada a de 1 a 6 y cada b de 0 a 6, y sacar una al azar es señalar un cuadro del tablero sin mirar.',
      'Sean cuales sean las dos claves, chocan en 10 cuadros. Lo que cambia es en cuáles.',
      'Con las que solo suman, que son las de la primera fila, sí hay parejas buenas y malas.',
    ],
    omite: [
      'El primo es 7, para que quepan todas. En una tabla de verdad es mayor que cualquier clave, y las funciones no se pueden contar una a una.',
      'Se miran dos claves. Lo que miden las listas sale de sumar lo que choca una con cada una de las demás.',
    ],
    fuentes: [
      { recurso: 'mit-6046j-2015-lec08', lugar: 'pp. 2 y 5' },
      { recurso: 'morin-ods-2015', lugar: '§5.1.1, p. 110' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'dos-claves',
      titulo: 'Dos claves y 42 funciones',
      invitacion:
        'Cada fila tiene su a y cada columna, su b. En un cuadro están las casillas a las que van las dos claves, y si son la misma va en negro. Cambia de claves y mira cuántos hay.',
      configuracion: {
        parejas: [
          [0, 3],
          [1, 3],
          [2, 6],
          [4, 5],
          [0, 5],
        ],
      },
      horizonte: 4,
      fotogramas: [0, 1, 4],
      prediccion: {
        pregunta: '¿Qué pasaría si la función no multiplicara, y solo se sacara al azar la b?',
        opciones: [
          'Lo mismo, todas las parejas chocarían igual de veces',
          'Habría parejas que no chocan nunca y otras que chocan en más de la mitad',
          'Todas las parejas chocarían siempre',
        ],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => {
          const [menos, mas] = [Math.min(...soloSumando(estado)), Math.max(...soloSumando(estado))];
          return menos === mas ? (menos === PRIMO ? 2 : 0) : 1;
        },
        explicacion: ([{ estado }]) => {
          const veces = soloSumando(estado);
          return `Esas son las de la primera fila. De las ${PRIMO}, estas parejas han chocado en ${veces.join(', ')}. Con las ${FUNCIONES.length} funciones, todas en ${cuantasChocan(estado.probadas[0])}. Con un primo mucho mayor que las casillas, quien sepa que solo se suma puede elegir claves que choquen casi siempre.`;
        },
      },
    },
  ],
};

export default registrar(mesaDeLaFamilia);
