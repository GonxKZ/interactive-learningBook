/** Un conjunto de tareas periódicas y dos reglas para repartirles el procesador: la cuenta y la simulación. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { utilizacion, type Pedida } from './cuentas.ts';
import { describir, narrar } from './narracion.ts';
import { caben, examinar, piezas, porcentaje } from './piezas.ts';
import {
  iniciar,
  reducir,
  siguiente,
  type Accion,
  type Configuracion,
  type Estado,
  type Suceso,
} from './simulacion.ts';

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-planificabilidad',
  iniciar,
  reducir,
  siguiente,
  describir,
  reloj: { momento: ({ ahora }) => ahora, describir: (momento) => `${momento} ms` },
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'nadie incumple un plazo',
      seCumple: ({ tareas }) => tareas.every(({ incumplidos }) => incumplidos === 0),
      exigible: (estado) => caben(estado) && !estado.alargada,
    },
    {
      nombre:
        'lo que han corrido las tareas y lo que ha descansado el procesador suman lo que marca el reloj',
      seCumple: ({ diario, ocioso, ahora }) =>
        diario.reduce((suma, { desde, hasta }) => suma + hasta - desde, ocioso) === ahora,
    },
  ],
};

const tarea = (nombre: string, computo: number, periodo: number): Pedida => ({ nombre, computo, periodo });

const MOTOR = tarea('motor', 1, 5);
const SENSOR = tarea('sensor', 2, 7);

const dosReglas = (computoDeA: number) => {
  const tareas = [tarea('A', computoDeA, 5), tarea('B', 4, 7)];
  return {
    configuracion: { regla: 'rm', tareas },
    comparar: {
      rotulos: ['Prioridades por frecuencia', 'El plazo más cercano'],
      configuracion: { regla: 'edf', tareas },
    },
  } as const;
};

const incumplidos = ({ tareas }: Estado): readonly number[] => tareas.map((una) => una.incumplidos);
const suma = (estado: Estado): number => incumplidos(estado).reduce((total, uno) => total + uno, 0);
const llegaTardeLaPrimera = (estado: Estado): boolean => (incumplidos(estado)[0] ?? 0) > 0;

export const mesaDePlanificabilidad: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-planificabilidad',
    titulo: '¿Caben estas tareas?',
    resumen:
      'Un procesador y varias tareas que se repiten. Primero sale la cuenta y luego se simula para ver si acertaba.',
    representa: [
      'Cada tarea recibe un trabajo cada cierto tiempo y tiene que acabarlo antes de que llegue el siguiente.',
      'Con prioridades por frecuencia manda la del periodo más corto. Con la otra regla, la que tenga el plazo más cerca en ese momento.',
      'Las dos reglas quitan el procesador a quien esté corriendo en cuanto llega alguien con más derecho.',
      'La simulación acaba cuando todas vuelven a llegar a la vez, porque desde ahí se repite.',
    ],
    omite: [
      'Cambiar de tarea no cuesta tiempo. En una cuenta de verdad se suma al trabajo de cada una.',
      'Las tareas no comparten nada, así que ninguna espera un mutex.',
      'Cada trabajo dura siempre lo mismo, salvo que lo alargues tú.',
      'Un trabajo que no llega a tiempo se tira. Otros sistemas lo acaban tarde, y entonces retrasa a los siguientes.',
    ],
    fuentes: [
      { recurso: 'liu-layland-1973-hard-real-time', lugar: 'p. 3 a 11 del PDF' },
      { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§12.2 y §12.3' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'justas',
      titulo: 'Más allá de la cota',
      invitacion:
        'El motor, el sensor y la pantalla piden el 98,6 % del procesador, y la cota para tres tareas es del 78,0 %. Avanza hasta el 40 y mira quién le quita tiempo a la pantalla.',
      configuracion: { regla: 'rm', tareas: [MOTOR, SENSOR, tarea('pantalla', 20, 40)] },
      horizonte: 32,
      fotogramas: [0, 3, 12, 24],
      prediccion: {
        pregunta: '¿Llega la pantalla a su plazo si va la última?',
        opciones: [
          'No, porque el 98,6 % pasa de la cota',
          'Sí, y le sobra tiempo',
          'Sí, y acaba justo cuando vence su plazo',
        ],
        segun: 'esta-historia',
        hastaElHorizonte: true,
        correcta: ([{ estado }]) => {
          const pantalla = estado.tareas[2];
          if (pantalla === undefined || pantalla.incumplidos > 0) return 0;
          return pantalla.peorRespuesta < pantalla.periodo ? 1 : 2;
        },
        explicacion: ([{ estado }]) =>
          `La pantalla acaba a los ${estado.tareas[2]?.peorRespuesta ?? 0} ms de llegar y su plazo son ${estado.tareas[2]?.periodo ?? 0}. Pasar de la cota no quiere decir que no quepan, solo que hay que hacer otra cuenta para saberlo.`,
      },
    },
    {
      id: 'dos-reglas',
      titulo: 'Las mismas tareas con dos reglas',
      invitacion:
        'La tarea A necesita 2 ms de cada 5 y la B, 4 de cada 7. Compara a quién le toca en el 5 con cada regla.',
      ...dosReglas(2),
      horizonte: 40,
      fotogramas: [0, 2, 3, 12],
      prediccion: {
        pregunta: '¿Se incumple algún plazo antes de que las dos vuelvan a coincidir?',
        opciones: [
          'Se incumple alguno con las dos',
          'Con prioridades fijas se incumple alguno y con el plazo más cercano, ninguno',
          'Con ninguna de las dos se incumple nada',
        ],
        segun: 'las-dos-historias',
        correcta: ([rm, edf]) => {
          if (suma(edf.estado) > 0) return 0;
          return suma(rm.estado) > 0 ? 1 : 2;
        },
        explicacion: ([rm, edf]) =>
          `Con prioridades fijas se incumplen ${suma(rm.estado)} y con el plazo más cercano, ${suma(edf.estado)}. En el 5, a B le falta 1 ms y su plazo vence en el 7. A llega con un plazo más lejano, pero con prioridades fijas pasa delante igual.`,
      },
    },
    {
      id: 'sobrecarga',
      titulo: 'Cuando no caben de ninguna manera',
      invitacion:
        'Ahora A necesita 3 ms de cada 5, así que entre las dos piden más de un procesador. Mira a quién le toca llegar tarde.',
      ...dosReglas(3),
      horizonte: 40,
      fotogramas: [0, 3, 8, 14],
      prediccion: {
        pregunta: '¿Quién llega tarde alguna vez con cada regla?',
        opciones: [
          'Solo B, con las dos reglas',
          'Con prioridades fijas, solo B; con el plazo más cercano, las dos',
          'Las dos, con las dos reglas',
        ],
        segun: 'las-dos-historias',
        correcta: ([rm, edf]) => {
          if (!llegaTardeLaPrimera(edf.estado)) return 0;
          return llegaTardeLaPrimera(rm.estado) ? 2 : 1;
        },
        explicacion: ([rm, edf]) => {
          const [a, b] = incumplidos(rm.estado);
          const [c, d] = incumplidos(edf.estado);
          return `Con prioridades fijas, A incumple ${a ?? 0} plazos y B, ${b ?? 0}. Con el plazo más cercano, A incumple ${c ?? 0} y B, ${d ?? 0}. Pidiendo el ${porcentaje(utilizacion(rm.estado.tareas))} alguien tiene que llegar tarde, y la regla decide quién.`;
        },
      },
    },
    {
      id: 'libre',
      titulo: 'Tus tareas',
      invitacion:
        'Cambia lo que necesita cada tarea y cada cuánto le llega trabajo. Mientras corre, puedes alargar un trabajo y ver a quién arrastra.',
      configuracion: { regla: 'rm', tareas: [MOTOR, SENSOR, tarea('radio', 1, 10)] },
      horizonte: 60,
      fotogramas: [0, 4, 12, 24],
    },
  ],
};

export default registrar(mesaDePlanificabilidad);
