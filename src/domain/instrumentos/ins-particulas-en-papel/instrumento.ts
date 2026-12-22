/**
 * La caja de partículas de papel, lo primero que se toca en el libro. Cuatro escenas: la caja suelta, la
 * hoja de diez filas, la caja sin rebote y la prueba de una frase.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { cajaDelCapitulo } from './caja.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { primeraSalida } from './estado.ts';
import { motor } from './motor.ts';
import { enumerar } from './palabras.ts';

const delCapitulo: Configuracion = { caja: cajaDelCapitulo, rebote: true, conjetura: null };
const NOMBRES = ['A', 'B', 'C', 'D'] as const;

export const mesaDeLaCaja: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-particulas-en-papel',
    titulo: 'Cuatro partículas en una caja',
    resumen:
      'Diez casillas en fila y cuatro partículas que avanzan una en cada paso y rebotan en las paredes.',
    representa: [
      'Cada paso sigue la regla que el lector aplica con lápiz, partícula a partícula.',
      'Las frases se prueban con todos los estados que puede tener la caja, y no con unos cuantos.',
    ],
    omite: [
      'Las partículas no chocan entre ellas. Si dos llegan a la misma casilla, comparten el sitio y siguen.',
      'El espacio y el tiempo van a saltos. Una partícula de verdad pasa por todos los puntos del camino, y dos que se cruzan aquí sin juntarse allí se encontrarían.',
    ],
    fuentes: [{ recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§3.2 y §3.3, pp. 48 y 49' }],
  },
  motor,
  escenarios: [
    {
      id: 'la-caja',
      titulo: 'Diez casillas y cuatro partículas',
      invitacion:
        'Haz avanzar la caja sin perder de vista la partícula A. Después ponla en otra casilla y vuelve a empezar.',
      configuracion: delCapitulo,
      horizonte: 40,
      fotogramas: [0, 1, 2],
    },
    {
      id: 'diez-filas',
      titulo: 'La hoja, fila a fila',
      invitacion: 'Calcula cada fila en tu hoja antes de mirar la de aquí.',
      configuracion: delCapitulo,
      horizonte: 9,
      fotogramas: [0, 9],
    },
    {
      id: 'sin-rebote',
      titulo: 'La caja sin rebote',
      invitacion: 'La regla ya no comprueba si la casilla existe. Mira cuándo se nota.',
      configuracion: { ...delCapitulo, rebote: false },
      comparar: { rotulos: ['Sin rebote', 'Con rebote'], configuracion: delCapitulo },
      horizonte: 6,
      fotogramas: [0, 3, 4],
      prediccion: {
        pregunta: '¿Cuál se sale primero de la caja?',
        opciones: ['A', 'B', 'C', 'D'],
        segun: 'esta-historia',
        hastaElHorizonte: true,
        correcta: ([{ estado }]) =>
          NOMBRES.findIndex((nombre) => primeraSalida(estado)?.nombres[0] === nombre),
        explicacion: ([{ estado }]) => {
          const salida = primeraSalida(estado);
          return salida === null
            ? 'No se sale ninguna.'
            : `Se sale ${enumerar(salida.nombres)}, en t = ${salida.t}. Es la que tiene la pared más cerca en el sentido en que va. D está pegada a una, pero le da la espalda.`;
        },
      },
    },
    {
      id: 'tu-invariante',
      titulo: 'Una frase a prueba',
      invitacion: 'Elige una frase sobre la caja y mira cuál de los tres pasos de la demostración falla.',
      configuracion: { ...delCapitulo, conjetura: 'a-sola' },
      horizonte: 3,
      fotogramas: [0, 3],
    },
  ],
};

export default registrar(mesaDeLaCaja);
