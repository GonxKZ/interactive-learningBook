import type { Mesa } from '../../laboratorios/nucleo/motor.ts';
import { registrar } from '../../laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const preguntas = ({ tareas }: Estado): number => tareas.reduce((van, tarea) => van + tarea.preguntas, 0);
const DEL_HUEVO = 1;

export const mesaDelEjecutor: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-poll-y-despertar',
    titulo: 'Quién avisa al ejecutor',
    resumen:
      'Un ejecutor pregunta a dos tareas, y cada una deja su despertador a quien sabe cuándo podrá seguir.',
    representa: [
      'La cola, los despertadores y los temporizadores de `ejemplos/futuros-y-pin/ejecutor`, con las mismas tareas y los mismos tiempos.',
      'Que un despertador no ejecuta nada. Pide un turno en la cola, y se puede usar aunque no haga falta.',
      'Que dos temporizadores que vencen a la vez pueden avisar en cualquier orden.',
    ],
    omite: [
      'Este ejecutor guarda sus tareas y, si nadie lo avisa, se queda dormido. En el del capítulo solo las conservan la cola y los despertadores. Si no queda ninguno, `recv` falla y el programa acaba con la tarea a medias.',
      'Lo que se tarda en preguntar, en despertar y en cambiar de hilo.',
      'Que un hilo podría acabar mientras se está preguntando. Para eso está el `Mutex` del temporizador.',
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
        'Las patatas tardan 300 ms y el huevo 100. Mira quién mete cada turno en la cola. Después puedes avisar tú, o hacer que una de las dos no se guarde el despertador.',
      configuracion: { esperas: [300, 100], sinAviso: [] },
      horizonte: 16,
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
      id: 'una-no-avisa',
      titulo: 'Un futuro que no deja el despertador',
      invitacion:
        'Las patatas contestan que todavía no y no le dan su despertador a nadie. Cuando todo se pare, avísalas tú y mira qué pasa.',
      configuracion: { esperas: [300, 100], sinAviso: [0] },
      horizonte: 16,
      fotogramas: [0, 2, 7, 8],
      prediccion: {
        pregunta: '¿Qué se ve desde fuera?',
        opciones: [
          'Un error que dice qué tarea falta',
          'Que el programa acaba sin las patatas',
          'Nada, el programa no acaba',
        ],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => (estado.acabado ? 1 : 2),
        explicacion: ([{ estado }]) =>
          `A los ${estado.ahora} ms acaba la espera y nadie se lo dice al ejecutor, que duerme con la cola vacía. No hay ningún error que leer. Desde fuera no se distingue de un programa que sigue trabajando.`,
      },
    },
    {
      id: 'avisos-de-mas',
      titulo: 'Dos avisos antes de tiempo',
      invitacion:
        'Las dos están esperando, y alguien ha avisado al huevo dos veces seguidas. Mira qué contesta cada vez.',
      configuracion: { esperas: [300, 100], sinAviso: [] },
      preparacion: [
        { tipo: 'preguntar' },
        { tipo: 'contestar' },
        { tipo: 'preguntar' },
        { tipo: 'contestar' },
        { tipo: 'avisar', tarea: DEL_HUEVO },
        { tipo: 'avisar', tarea: DEL_HUEVO },
      ],
      horizonte: 16,
      fotogramas: [0, 2, 4, 5],
      prediccion: {
        pregunta: '¿Qué consiguen esos dos avisos?',
        opciones: [
          'Que el huevo acabe antes',
          'Que el huevo se ejecute dos veces',
          'Dos preguntas más, y nada más',
        ],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => {
          const listo = estado.salida.filter((linea) => linea === 'el huevo: listo').length;
          return listo > 1 ? 1 : estado.tareas[DEL_HUEVO]?.preguntas === 4 ? 2 : 0;
        },
        explicacion: ([{ estado }]) =>
          `Al huevo se le pregunta ${estado.tareas[DEL_HUEVO]?.preguntas ?? 0} veces en lugar de dos. Las de más contestan que todavía no. Por eso se puede avisar por si acaso, y por eso un futuro no puede dar por hecho que ya está todo listo cuando le preguntan.`,
      },
    },
  ],
};

export default registrar(mesaDelEjecutor);
