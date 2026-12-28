import type { Mesa } from '../../laboratorios/nucleo/motor.ts';
import { registrar } from '../../laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const preguntas = ({ tareas }: Estado): number => tareas.reduce((van, tarea) => van + tarea.preguntas, 0);

export const mesaDelEjecutor: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-poll-y-despertar',
    titulo: 'Quién avisa al ejecutor',
    resumen:
      'Un ejecutor pregunta a varias tareas, y cada una deja su despertador a quien sabe cuándo podrá seguir.',
    representa: [
      'El ejecutor y el temporizador de `ejemplos/futuros-y-pin/ejecutor`, con las mismas tareas y los mismos tiempos.',
      'Que el despertador y lo que hay en la cola son lo mismo, un `Arc` de la tarea. Mientras alguien tenga uno, la tarea se conserva.',
      'Lo que ocurre si `poll` contesta `Pending` y no deja el despertador a nadie. Es lo que ha escrito el programa al quitarle esa línea.',
    ],
    omite: [
      'Lo que se tarda en preguntar, en despertar y en cambiar de hilo.',
      'Que un hilo podría acabar mientras se está preguntando. Para eso está el `Mutex` del temporizador.',
      'El `Arc` que tiene el ejecutor mientras pregunta. Aquí se ve uno solo, el que decide si la tarea se conserva.',
    ],
    fuentes: [
      { recurso: '10-2026-rust-async-book-print', lugar: '«Task Wakeups with Waker»' },
      { recurso: '10-2026-rust-async-book-print', lugar: '«Applied: Build an Executor»' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'dos-tareas',
      titulo: 'Dos tareas y un solo hilo',
      invitacion:
        'Las patatas tardan 300 ms y el huevo 100. Sigue la ficha de una de las dos desde que sale de la cola hasta que vuelve a entrar.',
      configuracion: { esperas: [300, 100], guarda: true },
      horizonte: 12,
      fotogramas: [0, 2, 4, 5, 11],
      prediccion: {
        pregunta: '¿Cuántas veces llama el ejecutor a `poll` hasta que acaban las dos?',
        opciones: ['Dos', 'Cuatro', 'Muchas, hasta que pasen los 300 ms'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => ({ 2: 0, 4: 1 })[preguntas(estado)] ?? 2,
        explicacion: ([{ estado }]) =>
          `En total, ${preguntas(estado)}. Cada tarea contesta una vez que todavía no y otra que sí. Entre las dos el ejecutor duerme, porque sabe que lo van a avisar.`,
      },
    },
    {
      id: 'tres-tareas',
      titulo: 'Las tres del capítulo',
      invitacion:
        'Hay una tarea más, la salsa, que tarda 200 ms. Cambia los tiempos y mira qué orden sale y cuánto se tarda en total.',
      configuracion: { esperas: [300, 100, 200], guarda: true },
      horizonte: 18,
      fotogramas: [0, 6, 9, 16],
      prediccion: {
        pregunta: '¿Cuánto tarda el programa en acabar las tres?',
        opciones: ['600 ms, que es la suma', '300 ms, lo que tarda la más lenta'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => (estado.ahora === 600 ? 0 : 1),
        explicacion: ([{ estado }]) =>
          `Tarda ${estado.ahora} ms. Las tres esperas van a la vez, cada una en el hilo de su temporizador, y al ejecutor le sobra con uno para atenderlas.`,
      },
    },
    {
      id: 'sin-despertador',
      titulo: 'Un futuro que no avisa',
      invitacion:
        'Al temporizador se le ha olvidado guardarse el despertador. Fíjate en lo que pasa con la ficha cuando la tarea contesta que todavía no.',
      configuracion: { esperas: [300, 100], guarda: false },
      horizonte: 12,
      fotogramas: [0, 2, 5],
      prediccion: {
        pregunta: '¿Qué hace este ejecutor?',
        opciones: [
          'Se queda esperando para siempre',
          'Espera los 300 ms y acaba bien',
          'Acaba enseguida, y no hay nada listo',
        ],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => (!estado.acabado ? 0 : estado.ahora > 0 ? 1 : 2),
        explicacion: ([{ estado }]) =>
          `Acaba a los ${estado.ahora} ms. El despertador era lo único que conservaba cada tarea, y sin él se destruyen a medias. Como ya nadie puede llenar la cola, el ejecutor da el trabajo por hecho. El de antes, que dormía con \`park\`, se habría quedado dormido para siempre. No avisa ninguno de los dos.`,
      },
    },
  ],
};

export default registrar(mesaDelEjecutor);
