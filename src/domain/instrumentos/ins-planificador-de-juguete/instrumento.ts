/** Un planificador de juguete: el mismo trabajo con un superbucle, con prioridades y por turnos. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { describir, narrar } from './narracion.ts';
import { examinar, piezas } from './piezas.ts';
import {
  iniciar,
  reducir,
  siguiente,
  type Accion,
  type Configuracion,
  type Estado,
  type Suceso,
  type TareaPedida,
} from './planificador.ts';

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-planificador-de-juguete',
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
      nombre: 'corre una tarea como mucho',
      seCumple: ({ tareas, actual }) =>
        tareas.filter(({ estado }) => estado === 'en-ejecucion').length === (actual === null ? 0 : 1),
    },
    {
      nombre:
        'lo que han corrido las tareas y lo que ha descansado el procesador suman lo que marca el reloj',
      seCumple: ({ tareas, ocioso, ahora }) =>
        tareas.reduce((suma, { corrido }) => suma + corrido, ocioso) === ahora,
    },
    {
      nombre: 'nadie llega a correr mientras espera otra más urgente',
      seCumple: ({ tareas, diario }) => {
        const ultimo = diario.at(-1);
        if (ultimo === undefined) return true;
        const urgencia = tareas[ultimo.tarea]?.prioridad ?? 0;
        return tareas.every(
          ({ estado, prioridad, desde }) =>
            estado !== 'lista' || prioridad <= urgencia || desde >= ultimo.hasta,
        );
      },
      exigible: ({ politica }) => politica === 'expropiativa',
    },
  ],
};

const MOTOR: TareaPedida = { nombre: 'motor', prioridad: 2, ritmo: { periodo: 5, trabajo: 1 } };
const PANTALLA: TareaPedida = { nombre: 'pantalla', prioridad: 1, ritmo: { periodo: 40, trabajo: 20 } };
const calcula = (nombre: string, prioridad: number): TareaPedida => ({ nombre, prioridad, ritmo: null });

const conPrioridades: Configuracion = {
  politica: 'expropiativa',
  turnos: true,
  tic: 1,
  tareas: [MOTOR, PANTALLA],
};

const tresIguales = {
  ...conPrioridades,
  tareas: [calcula('filtra', 1), calcula('comprime', 1), calcula('cifra', 1)],
};

const siempreLista = (prioridad: number): Configuracion => ({
  ...conPrioridades,
  tareas: [calcula('calcula', prioridad), MOTOR, PANTALLA],
});

/** Cuándo ha acumulado una tarea tantos milisegundos de procesador; `null` si aún no. */
function cuandoLleva({ diario }: Estado, tarea: number, ms: number): number | null {
  let lleva = 0;
  for (const tramo of diario) {
    if (tramo.tarea !== tarea) continue;
    const dura = tramo.hasta - tramo.desde;
    if (lleva + dura >= ms) return tramo.desde + ms - lleva;
    lleva += dura;
  }
  return null;
}

export const mesaDelPlanificador: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-planificador-de-juguete',
    titulo: 'Un planificador de juguete',
    resumen: 'Un solo procesador y varias tareas. Cambia quién decide a cuál le toca y mira quién espera.',
    representa: [
      'Con prioridades, corre siempre la tarea lista más urgente, y entra en cuanto despierta.',
      'Las tareas de la misma prioridad se turnan en cada tic, si los turnos están encendidos.',
      'Un superbucle llama a las funciones por orden y espera a que cada una vuelva.',
      'El planificador solo mira el reloj en los tics, así que una tarea puede despertar más tarde de su hora.',
    ],
    omite: [
      'Cambiar de tarea no cuesta tiempo. En un chip son unas decenas de instrucciones, más las del tic.',
      'Las tareas solo esperan al reloj o a un aviso. Las colas, los semáforos y los mutex no están.',
      'Una tarea con trabajo atrasado pasa por la lista antes de seguir. En FreeRTOS seguiría corriendo sin soltar el procesador.',
    ],
    fuentes: [
      { recurso: 'barry-2024-mastering-freertos', lugar: '§4.6 y §4.12, p. 60 y 88 a 95' },
      { recurso: '16_lib_2012_aosa_v2_freertos', lugar: '§3.3' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'superbucle',
      titulo: 'El motor y la pantalla',
      invitacion:
        'El motor necesita 1 ms cada 5 y la pantalla, 20 ms cada 40. Avanza las dos historias y mira cuánto espera el motor.',
      configuracion: { ...conPrioridades, politica: 'superbucle' },
      comparar: { rotulos: ['Con un superbucle', 'Con prioridades'], configuracion: conPrioridades },
      horizonte: 30,
      fotogramas: [0, 4, 8, 16],
      prediccion: {
        pregunta: '¿Cuándo termina la pantalla su dibujo si el motor puede quitarle el procesador?',
        opciones: [
          'En el 21, como con el superbucle',
          'En el 25',
          'No termina, porque empieza de nuevo cada vez que se lo quitan',
        ],
        segun: 'las-dos-historias',
        hastaElHorizonte: true,
        correcta: ([, { estado }]) => {
          const acaba = cuandoLleva(estado, 1, 20);
          return acaba === null ? 2 : acaba === 21 ? 0 : 1;
        },
        explicacion: ([bucle, prioridades]) =>
          `Con el superbucle acaba en el ${String(cuandoLleva(bucle.estado, 1, 20) ?? 'horizonte')} y con prioridades, en el ${String(cuandoLleva(prioridades.estado, 1, 20) ?? 'horizonte')}. El dibujo no repite nada: tarda más en acabar exactamente lo que el motor ha corrido en medio.`,
      },
    },
    {
      id: 'turnos',
      titulo: 'Tres iguales que nunca esperan',
      invitacion:
        'Las tres tienen la misma prioridad y siempre algo que calcular. En una historia el tic las turna y en la otra no.',
      configuracion: tresIguales,
      comparar: {
        rotulos: ['Con turnos', 'Sin turnos'],
        configuracion: { ...tresIguales, turnos: false },
      },
      horizonte: 18,
      fotogramas: [0, 2, 6, 18],
      prediccion: {
        pregunta: '¿Cuántas de las tres llegan a correr si se apagan los turnos?',
        opciones: ['Las tres, a otro ritmo', 'Dos', 'Una'],
        segun: 'las-dos-historias',
        hastaElHorizonte: true,
        correcta: ([, { estado }]) => 3 - estado.tareas.filter(({ corrido }) => corrido > 0).length,
        explicacion: ([turnos, sin]) =>
          `Con turnos han corrido ${turnos.estado.tareas.map(({ corrido }) => corrido).join(', ')} ms. Sin ellos, ${sin.estado.tareas.map(({ corrido }) => corrido).join(', ')}. Entre iguales, el tic solo sirve para algo si puede cambiar de tarea, y ninguna de las tres se va a dormir por su cuenta.`,
      },
    },
    {
      id: 'inanicion',
      titulo: 'Una tarea que nunca espera',
      invitacion:
        'Hay una tarea, «calcula», que siempre tiene algo que hacer. Mira qué les pasa a las demás cuando es la más urgente y cuando es la menos.',
      configuracion: siempreLista(3),
      comparar: {
        rotulos: ['Es la más urgente', 'Es la menos urgente'],
        configuracion: siempreLista(0),
      },
      horizonte: 22,
      fotogramas: [0, 1, 11, 22],
      prediccion: {
        pregunta: '¿Cuántos de los pasos que le tocan llega a dar el motor cuando «calcula» está por encima?',
        opciones: ['Todos, aunque tarde', 'Alguno, cuando el planificador le haga un hueco', 'Ninguno'],
        segun: 'esta-historia',
        hastaElHorizonte: true,
        correcta: ([{ estado }]) => {
          const pasos = estado.tareas[1];
          if (pasos === undefined || pasos.hechas === 0) return 2;
          return pasos.vencidas.length === 0 ? 0 : 1;
        },
        explicacion: ([{ estado }]) =>
          `Le han tocado ${estado.tareas[1]?.vencidas.length ?? 0} y ha dado ${estado.tareas[1]?.hechas ?? 0}. El planificador no hace huecos ni lleva la cuenta de quién espera desde hace más tiempo. Solo mira qué tarea lista tiene la prioridad más alta.`,
      },
    },
    {
      id: 'libre',
      titulo: 'Libre',
      invitacion:
        'Cambia prioridades, ritmos y quién decide. Mientras corre, puedes avisar a una tarea, apartarla o reanudarla.',
      configuracion: {
        ...conPrioridades,
        tareas: [
          { nombre: 'motor', prioridad: 3, ritmo: { periodo: 5, trabajo: 1 } },
          { nombre: 'sensor', prioridad: 2, ritmo: { periodo: 10, trabajo: 3 } },
          { nombre: 'pantalla', prioridad: 1, ritmo: { periodo: 20, trabajo: 6 } },
        ],
      },
      horizonte: 60,
      fotogramas: [0, 6, 14, 30],
    },
  ],
};

export default registrar(mesaDelPlanificador);
