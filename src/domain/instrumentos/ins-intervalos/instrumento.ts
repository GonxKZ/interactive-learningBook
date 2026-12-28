/** La misma pregunta y el mismo cambio, hechos a varias estructuras a la vez. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { valorDe } from './estructuras.ts';
import { motor } from './motor.ts';
import { ordinal } from './texto.ts';

const NUMEROS = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3];

export const mesaDeIntervalos: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-intervalos',
    titulo: 'Cinco maneras de guardar lo mismo',
    resumen:
      'Dieciséis números guardados en una lista, en totales, en un árbol de Fenwick, en uno de segmentos y en una tabla dispersa. A todas se les pide lo mismo, y se ve qué casillas lee y corrige cada una.',
    representa: [
      'Todas las casillas de cada estructura, con el tramo que resumen y lo que vale.',
      'Las que se leen para contestar, y las que hay que corregir cuando cambia un número.',
      'La respuesta de cada una al lado de la que sale mirando los números uno a uno.',
    ],
    omite: [
      'Lo que tarda cada una. Aquí se cuentan casillas, y en un procesador importa también en qué línea de caché están y si el siguiente salto se puede adivinar.',
      'Los cambios de un tramo entero con notas pendientes, que están en el laboratorio 8.',
      'Las listas que no miden una potencia de dos.',
    ],
    fuentes: [
      { recurso: 'fenwick-1993-bit-tr88', lugar: 'pp. 2 y 3, qué guarda cada casilla y cómo se suma' },
      { recurso: 'slotin-2022-alg-12_segment_trees', lugar: '«Segment Tree Structure»' },
      { recurso: 'laaksonen-2018-cph', lugar: 'pp. 94 y 95, los totales y la tabla dispersa' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'preguntar-y-cambiar',
      titulo: 'Una pregunta y un cambio',
      invitacion:
        'Primero se pide lo que suman once números. Después cambia uno de ellos, y cada estructura tiene que ponerse al día. Luego pregunta tú, arrastrando por la regla los tiradores de la pinza.',
      configuracion: {
        operacion: 'suma',
        numeros: NUMEROS,
        estructuras: ['lista', 'totales', 'fenwick', 'segmentos'],
        tareas: [
          { tipo: 'preguntar', del: 3, al: 13 },
          { tipo: 'cambiar', sitio: 3, pone: 7 },
          { tipo: 'preguntar', del: 3, al: 13 },
        ],
      },
      horizonte: 2,
      fotogramas: [0, 1, 2],
      prediccion: {
        pregunta: '¿Cuál tocará menos casillas, contando la pregunta y el cambio?',
        opciones: ['La lista', 'Los totales', 'El árbol de Fenwick', 'El árbol de segmentos'],
        segun: 'esta-historia',
        hastaElHorizonte: true,
        correcta: ([{ estado }]) => {
          const cuentas = estado.estructuras.map((estructura) => estado.tocadas[estructura]);
          return cuentas.indexOf(Math.min(...cuentas));
        },
        explicacion: ([
          {
            estado: { tocadas },
          },
        ]) =>
          `Son ${tocadas.lista} en la lista, ${tocadas.totales} en los totales, ${tocadas.fenwick} en el de Fenwick y ${tocadas.segmentos} en el de segmentos. Los totales contestan con dos lecturas y luego lo pagan al cambiar.`,
      },
    },
    {
      id: 'el-menor',
      titulo: 'El menor en lugar de la suma',
      invitacion:
        'Ahora cada casilla guarda el menor de los números de su tramo. Se pide el menor desde el principio, cambia un número y se pide el de un trozo de en medio.',
      configuracion: {
        operacion: 'minimo',
        numeros: NUMEROS,
        estructuras: ['lista', 'fenwick', 'segmentos'],
        tareas: [
          { tipo: 'preguntar', del: 1, al: 13 },
          { tipo: 'cambiar', sitio: 7, pone: 6 },
          { tipo: 'preguntar', del: 5, al: 13 },
        ],
      },
      horizonte: 3,
      fotogramas: [0, 1, 2, 3],
      prediccion: {
        pregunta: '¿Cuál no podrá contestar a la última pregunta?',
        opciones: ['La lista', 'El árbol de Fenwick', 'El árbol de segmentos'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => estado.ultimo?.trabajos.findIndex(({ sale }) => sale === null) ?? -1,
        explicacion: ([{ estado }]) => {
          const { ultimo, numeros } = estado;
          if (ultimo?.tarea.tipo !== 'preguntar') return '';
          const hasta = (sitio: number): string =>
            `Hasta el ${ordinal(sitio)} es ${valorDe('minimo', numeros, { de: 0, hasta: sitio })}`;
          return `Con el de Fenwick solo se sabe el menor desde el principio. ${hasta(ultimo.tarea.al)}, y h${hasta(ultimo.tarea.del - 1).slice(1)}. De lo que hay en medio no dice nada, porque un mínimo no se puede quitar de otro.`;
        },
      },
    },
    {
      id: 'trozos-que-se-pisan',
      titulo: 'Dos trozos que se pisan',
      invitacion:
        'La tabla dispersa tapa cualquier intervalo con dos trozos iguales. Si hace falta, se pisan, y lo que está en los dos va a rayas. Aquí se le pide una suma.',
      configuracion: {
        operacion: 'suma',
        numeros: NUMEROS,
        estructuras: ['lista', 'segmentos', 'dispersa'],
        tareas: [{ tipo: 'preguntar', del: 4, al: 14 }],
      },
      horizonte: 1,
      fotogramas: [0, 1],
      prediccion: {
        pregunta: '¿Qué contestará la tabla dispersa?',
        opciones: ['La suma buena', 'Una mayor', 'Una menor'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => {
          const { trabajos = [], buena = 0 } = estado.ultimo ?? {};
          const suya = trabajos.find(({ estructura }) => estructura === 'dispersa')?.sale ?? 0;
          return suya === buena ? 0 : suya > (buena ?? 0) ? 1 : 2;
        },
        explicacion: ([{ estado }]) => {
          const { trabajos = [], buena } = estado.ultimo ?? {};
          const suya = trabajos.find(({ estructura }) => estructura === 'dispersa')?.sale;
          return `Da ${suya ?? ''} y suman ${buena ?? ''}. Los que están en los dos trozos se cuentan dos veces. Con el menor da igual mirar dos veces el mismo número, y con la suma no.`;
        },
      },
    },
    {
      id: 'libre',
      titulo: 'Pregunta tú',
      invitacion:
        'Arrastra los tiradores de la regla para preguntar por lo que hay entre dos sitios. Con un toque marcas uno solo, y entonces también puedes cambiar ese número.',
      configuracion: {
        operacion: 'suma',
        numeros: NUMEROS,
        estructuras: ['lista', 'totales', 'fenwick', 'segmentos'],
        tareas: [
          { tipo: 'preguntar', del: 6, al: 12 },
          { tipo: 'cambiar', sitio: 9, pone: 20 },
          { tipo: 'preguntar', del: 1, al: 16 },
        ],
      },
      horizonte: 3,
      fotogramas: [0, 1, 2, 3],
    },
  ],
};

export default registrar(mesaDeIntervalos);
