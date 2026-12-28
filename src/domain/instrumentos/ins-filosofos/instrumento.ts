import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { TODOS } from './mesa.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { COMO_SE_LLAMA } from './palabras.ts';

/** La historia que imprime el programa y, detrás, los turnos que hacen falta para que coman los que puedan. */
const UNO_DETRAS_DE_OTRO = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 3, 3, 2, 2, 1, 1, 0, 0, 4, 4, 4];

/** Se sientan el 1 y el 2. Después, cada vez que el 1 come, vuelve y coge sus palillos antes de que mire el 2. */
const EL_VECINO_VUELVE = [1, 1, 1, 2, 2, ...[1, 2, 3].flatMap(() => [1, 1, 1, 1, 2])];

/** Se sientan, cogen el suyo y, desde ahí, a cada uno le toca dos veces seguidas. */
const DE_DOS_EN_DOS = [
  ...TODOS,
  ...TODOS,
  ...[1, 2, 3].flatMap(() => TODOS.flatMap((quien) => [quien, quien])),
];

const TURNOS_DEL_2 = EL_VECINO_VUELVE.filter((quien) => quien === 2).length;
const comidasDe = ({ comidas }: Estado, quien: number): number => comidas[quien] ?? 0;
const cuantosComen = ({ comidas }: Estado): number => comidas.filter((cuantas) => cuantas > 0).length;

export const mesaDeLosFilosofos: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-filosofos',
    titulo: 'Cinco filósofos y cinco palillos',
    resumen:
      'La mesa del capítulo, con los seis planes del programa. En cada paso le toca a uno, y hace lo que puede con los palillos que encuentra.',
    representa: [
      'Con cada plan se puede llegar a las mismas situaciones que cuenta el programa del capítulo, ni una más ni una menos.',
      'Quién va después no lo decide nadie. En la mesa libre lo eliges tú, que haces de planificador.',
      'Con un turno para cada palillo, quien lo ha pedido va antes que quien vuelve.',
    ],
    omite: [
      'Los turnos van de uno en uno. En un procesador con varios núcleos, dos hilos pueden ir a la vez a por el mismo cerrojo, y uno de los dos llega antes.',
      'Quien no puede seguir mira y se queda igual. Un hilo de verdad se dormiría hasta que le avisaran.',
      'Los cinco piensan y comen en un momento. No se cuenta cuánto tiempo se pasa esperando.',
    ],
    fuentes: [{ recurso: 'mit-6172-2018-lec16', lugar: 'diap. 23' }],
  },
  motor,
  escenarios: [
    {
      id: 'todos-a-la-vez',
      titulo: 'Se sientan los cinco y empiezan a coger',
      invitacion:
        'Los turnos son los mismos en las dos historias. Cada uno se sienta y va a por su primer palillo. Mira adónde van las flechas de los que esperan.',
      configuracion: { plan: 'izquierdo', turnos: UNO_DETRAS_DE_OTRO },
      comparar: {
        rotulos: [COMO_SE_LLAMA.izquierdo, COMO_SE_LLAMA.numerados],
        configuracion: { plan: 'numerados', turnos: UNO_DETRAS_DE_OTRO },
      },
      horizonte: UNO_DETRAS_DE_OTRO.length,
      fotogramas: [0, 5, 10],
      prediccion: {
        pregunta: '¿Cuántos filósofos llegan a comer con cada plan?',
        opciones: [
          'Los cinco con los dos',
          'Ninguno con ninguno',
          'Ninguno con el primero y los cinco con el segundo',
          'Ninguno con el primero y cuatro con el segundo',
        ],
        segun: 'las-dos-historias',
        correcta: ([{ estado: una }, { estado: otra }]) =>
          cuantosComen(una) > 0
            ? 0
            : cuantosComen(otra) === 0
              ? 1
              : cuantosComen(otra) === TODOS.length
                ? 2
                : 3,
        explicacion: ([{ estado: una }, { estado: otra }]) =>
          `Han comido ${cuantosComen(una)} con el primer plan y ${cuantosComen(otra)} con el segundo. En el primero, cada uno tiene un palillo y espera el de su vecino, y las cinco esperas se cierran en un corro. En el segundo, el 4 tiene que empezar por el palillo 0, que ya está cogido, y espera con las manos vacías. El palillo 4 se queda en la mesa y lo coge el 3. Cuando come y deja los suyos puede seguir el 2, y así hasta que han comido todos.`,
      },
    },
    {
      id: 'uno-no-come',
      titulo: 'El que mira siempre en mal momento',
      invitacion:
        'Solo se sientan el 1 y el 2, que comparten el palillo 2. Los turnos son los mismos en las dos historias. Cuenta cuántas veces come cada uno.',
      configuracion: { plan: 'numerados', turnos: EL_VECINO_VUELVE },
      comparar: {
        rotulos: [COMO_SE_LLAMA.numerados, COMO_SE_LLAMA['por-turno']],
        configuracion: { plan: 'por-turno', turnos: EL_VECINO_VUELVE },
      },
      horizonte: EL_VECINO_VUELVE.length,
      fotogramas: [0, 5, 10, EL_VECINO_VUELVE.length],
      prediccion: {
        pregunta: `¿En qué historia come el 2, si en las dos le toca ${TURNOS_DEL_2} veces?`,
        opciones: [
          'En las dos',
          'Solo en la de los palillos numerados',
          'Solo si van por turno',
          'En ninguna',
        ],
        segun: 'las-dos-historias',
        correcta: ([{ estado: una }, { estado: otra }]) =>
          comidasDe(una, 2) > 0 ? (comidasDe(otra, 2) > 0 ? 0 : 1) : comidasDe(otra, 2) > 0 ? 2 : 3,
        explicacion: ([{ estado: una }]) =>
          `Sin turno, el 1 deja el palillo en la mesa y lo vuelve a coger antes de que el 2 mire. En esa historia el 1 ya ha comido ${comidasDe(una, 1)} veces, y podría seguir así siempre. Cuando se da por turno, el 2 lo pide la primera vez que mira, y el 1 lo encuentra reservado al volver.`,
      },
    },
    {
      id: 'libre',
      titulo: 'Decide tú a quién le toca',
      invitacion:
        'Con este plan y estos turnos, los cinco se mueven y no come ninguno. Rompe el orden con los botones, o elige otro plan.',
      configuracion: { plan: 'lo-suelta', turnos: DE_DOS_EN_DOS },
      horizonte: DE_DOS_EN_DOS.length,
      fotogramas: [0, 10, 11, 12],
    },
  ],
};

export default registrar(mesaDeLosFilosofos);
