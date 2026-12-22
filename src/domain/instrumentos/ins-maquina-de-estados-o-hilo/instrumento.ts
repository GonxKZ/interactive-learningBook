import type { Mesa } from '../../laboratorios/nucleo/motor.ts';
import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { motor } from './motor.ts';

/** Lo que hay en los cuatro primeros sitios de `texto` al acabar la única conversación de la escena. */
const primerosCuatro = ({ conversaciones }: Estado): string =>
  (conversaciones[0]?.maquina.texto ?? [])
    .slice(0, 4)
    .map((letra) => letra ?? ' ')
    .join('');

const entregadosPorTodos = ({ conversaciones }: Estado): string =>
  conversaciones
    .map(({ maquina, hilo }) => [...maquina.entregados, '/', ...hilo.entregados].join(' '))
    .join(' | ');

const cuantos = ({ conversaciones }: Estado, quien: 'maquina' | 'hilo'): number =>
  conversaciones.reduce((total, conversacion) => total + conversacion[quien].entregados.length, 0);

export const mesaDeEstadosOHilo: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-maquina-de-estados-o-hilo',
    titulo: 'Dónde guarda cada uno por dónde iba',
    resumen: 'Una máquina de estados y un hilo reciben los mismos bytes y arman los mismos mensajes.',
    representa: [
      'Las dos versiones de `ejemplos/datos-y-operaciones/protocolo`, sentencia a sentencia, con sus mismas variables.',
      'Qué variables del hilo existen en cada momento, según el bloque en el que está parado.',
      'La décima letra, que cae fuera de `texto` en las dos versiones.',
    ],
    omite: [
      'El tiempo que pasa entre que llega un byte y el hilo despierta. Aquí las dos versiones lo atienden en el mismo paso.',
      'Lo que ocurre después de escribir fuera de `texto`. Es comportamiento indefinido, y la simulación se para ahí en lugar de inventarlo.',
      'El cierre de la conversación, que en las dos versiones es el final del programa.',
    ],
    fuentes: [
      { recurso: '03-guia_curso-2024-mit-61810-l-threads', lugar: '«are threads efficient?»' },
      { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§3.5.3 y §6.5.7, párr. 9' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'una-conversacion',
      titulo: 'Los mismos bytes para las dos',
      invitacion:
        'Llega «4hola3sol», letra a letra. Párate a mitad de un mensaje y busca en el hilo cada cosa que la máquina tiene apuntada.',
      configuracion: { llegan: ['4hola3sol'] },
      horizonte: 9,
      fotogramas: [0, 3, 5, 9],
      prediccion: {
        pregunta: '¿Qué hay en los cuatro primeros bytes de `texto` cuando acaba el segundo mensaje?',
        opciones: ['La palabra «sol» y un hueco', 'La palabra «sola»', 'La palabra «hola»'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => ['sol ', 'sola', 'hola'].indexOf(primerosCuatro(estado)),
        explicacion: ([{ estado }]) =>
          `Hay «${primerosCuatro(estado)}». Nadie borra \`texto\` entre un mensaje y otro, y la última letra es del anterior. Por eso hace falta saber cuántas cuentan.`,
      },
    },
    {
      id: 'dos-a-la-vez',
      titulo: 'Dos conversaciones mezcladas',
      invitacion:
        'Llegan «4hola3sol» y «2no5adios», y tú eliges de cuál es la siguiente letra. Intenta que una estropee a la otra.',
      configuracion: { llegan: ['4hola3sol', '2no5adios'] },
      horizonte: 18,
      fotogramas: [0, 6, 18],
      prediccion: {
        pregunta: '¿Puede el orden en que se mezclan las letras cambiar lo que dice algún mensaje?',
        opciones: [
          'No, da igual cómo se mezclen',
          'Sí, si una conversación cae en medio de un mensaje de la otra',
        ],
        segun: 'todas-las-historias',
        correcta: (finales) =>
          new Set(finales.map(({ estado }) => entregadosPorTodos(estado))).size === 1 ? 0 : 1,
        explicacion: ([{ estado }]) =>
          `Cada conversación tiene su \`struct\` y su hilo, y ninguna mira lo de la otra. Se mezclen como se mezclen, cada versión entrega ${cuantos(estado, 'maquina')} mensajes y son los mismos.`,
      },
    },
    {
      id: 'un-cero',
      titulo: 'Un mensaje de cero letras',
      invitacion:
        'Al otro lado no cumplen el trato, y el primer mensaje dice que tiene cero letras. Sigue a las dos versiones después de ese byte.',
      configuracion: { llegan: ['04hola3sol4hola'] },
      horizonte: 15,
      fotogramas: [0, 1, 6, 11],
      prediccion: {
        pregunta: '¿Quién entrega más mensajes?',
        opciones: ['Las dos versiones, los mismos', 'La máquina de estados', 'El hilo'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => {
          const diferencia = cuantos(estado, 'maquina') - cuantos(estado, 'hilo');
          return diferencia === 0 ? 0 : diferencia > 0 ? 1 : 2;
        },
        explicacion: ([{ estado }]) =>
          `La máquina entrega ${cuantos(estado, 'maquina')} y el hilo ${cuantos(estado, 'hilo')}. La máquina resta uno antes de preguntar si ha llegado a cero, y si empieza en cero no vuelve a pasar por él.`,
      },
    },
  ],
};

export default registrar(mesaDeEstadosOHilo);
