import type { Mesa } from '../../laboratorios/nucleo/motor.ts';
import { registrar } from '../../laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const DOS_PARES = `Stream.of(5, 2, 8, 1, 4, 6)
  .filter(n -> n % 2 == 0)
  .map(n -> n * 10)
  .limit(2)
  .toList()`;

const EL_MENOR = `Stream.of(4, 1, 3, 2)
  .sorted()
  .map(n -> n * 10)
  .findFirst()`;

const LIMITE_DELANTE = `Stream.iterate(1, n -> n + 1)
  .limit(3)
  .filter(n -> n % 2 == 0)
  .toList()`;

const LIMITE_DETRAS = `Stream.iterate(1, n -> n + 1)
  .filter(n -> n % 2 == 0)
  .limit(3)
  .toList()`;

const pedidos = ({ elementos }: Estado): number => elementos.filter(({ como }) => como !== 'espera').length;
/** Los que han llegado a una fila. */
const queLlegan = ({ elementos }: Estado, fila: number): number =>
  elementos.filter(({ en }) => en >= fila).length;

export const mesaDeLaTuberia: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-tuberia-perezosa',
    titulo: 'Por dónde pasa cada elemento',
    resumen: 'Una tubería de Java con las operaciones que se quieran, y los elementos bajando de uno en uno.',
    representa: [
      'El orden en que una tubería de Java pide, descarta, cambia y guarda sus elementos. Se ha comparado con el de Java 21 en ochocientas tuberías al azar.',
      'Quién avisa de que ya tiene bastante, y hasta dónde llega ese aviso.',
      'Que `sorted` no hace nada si le llegan ordenados, y que `count` no pide ninguno cuando ya sabe cuántos hay.',
    ],
    omite: [
      'Las tuberías en paralelo, que reparten la fuente entre varios hilos.',
      'Los objetos que hacen falta para montarla. Cada operación es uno, y sale uno más para recibir los elementos.',
      'Las demás operaciones, como `flatMap` y `collect`. Los números son `int`, con sus 32 bits.',
    ],
    fuentes: [
      { recurso: '09-2026-java-util-stream-package-javadoc', lugar: '«Stream operations and pipelines»' },
      { recurso: '09-2026-java-util-stream-package-javadoc', lugar: '«No storage»' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'dos-pares',
      titulo: 'Dos pares de una fila de seis',
      invitacion:
        'Cada columna es un número y cada fila, una operación. Mira hasta dónde baja cada uno, y cuándo se deja de pedir. Después monta tu propia fila.',
      configuracion: { programa: DOS_PARES },
      horizonte: 24,
      fotogramas: [0, 2, 7, 13],
      prediccion: {
        pregunta: '¿Cuántos de los seis números se le piden a la fuente?',
        opciones: ['Los seis', 'Tres', 'Dos'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => ({ 6: 0, 3: 1, 2: 2 })[pedidos(estado)] ?? 0,
        explicacion: ([{ estado }]) =>
          `Se piden ${pedidos(estado)}. El 5 no pasa del filtro, y con el 2 y el 8 \`limit\` ya tiene los dos que quería. Los demás siguen en la fuente, y ni \`filter\` ni \`map\` los han visto.`,
      },
    },
    {
      id: 'ordenar-para-el-primero',
      titulo: 'Ordenar para quedarse con uno',
      invitacion:
        'Al final solo hace falta el primero, pero en medio hay un `sorted`. Fíjate en dónde se paran todos.',
      configuracion: { programa: EL_MENOR },
      horizonte: 20,
      fotogramas: [0, 4, 9, 13],
      prediccion: {
        pregunta: '¿Cuántos números llegan a `map`, que está detrás de `sorted`?',
        opciones: ['Los cuatro', 'Uno', 'Ninguno'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => ({ 4: 0, 1: 1 })[queLlegan(estado, 2)] ?? 2,
        explicacion: ([{ estado }]) =>
          `${queLlegan(estado, 2) === 1 ? 'Llega uno' : `Llegan ${queLlegan(estado, 2)}`}. A \`sorted\` han llegado los ${pedidos(estado)}, porque sin verlos todos no sabía cuál iba delante. Desde él empieza otro bucle, y \`findFirst\` lo para en cuanto recibe uno.`,
      },
    },
    {
      id: 'limite-delante-o-detras',
      titulo: 'Contar antes o después de filtrar',
      invitacion:
        'La fuente no se acaba nunca, y las dos filas tienen las mismas operaciones en distinto orden. ¿Dónde cuenta `limit` en cada una?',
      configuracion: { programa: LIMITE_DELANTE },
      comparar: { rotulos: ['Primero limit', 'Primero filter'], configuracion: { programa: LIMITE_DETRAS } },
      horizonte: 24,
      fotogramas: [0, 6, 11],
      prediccion: {
        pregunta: '¿Cuántos números le pide cada una a la fuente?',
        opciones: ['Tres las dos', 'Tres la primera y seis la segunda', 'La segunda no para nunca'],
        segun: 'las-dos-historias',
        correcta: ([una, otra]) =>
          !otra.estado.acabado ? 2 : pedidos(una.estado) === pedidos(otra.estado) ? 0 : 1,
        explicacion: ([una, otra]) =>
          `La primera pide ${pedidos(una.estado)} y da \`${una.estado.resultado ?? ''}\`. La segunda pide ${pedidos(otra.estado)} y da \`${otra.estado.resultado ?? ''}\`. \`limit\` cuenta los que pasan por donde está. Delante del filtro cuenta también los impares, y detrás espera a tener tres pares.`,
      },
    },
  ],
};

export default registrar(mesaDeLaTuberia);
