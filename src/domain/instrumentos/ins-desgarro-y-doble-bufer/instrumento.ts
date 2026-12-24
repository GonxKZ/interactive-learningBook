import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { ALTO, TURNOS_POR_IMAGEN } from './pantalla.ts';

const ABRASH = '15_lib_1997_abrash_graphics_programming_black_book_complete';

/** Los turnos que hacen falta para que el monitor acabe tantas imágenes. */
const hastaAcabar = (imagenes: number): number => (imagenes - 1) * TURNOS_POR_IMAGEN + ALTO;

const ENTERAS = ['Ninguna', 'Una', 'Dos', 'Tres', 'Las cuatro'] as const;
const PUESTAS = [
  'Siete los dos',
  'Siete, y el que tarda más, seis',
  'Siete, y el que tarda más, cuatro',
  'Cuatro los dos',
] as const;

export const mesaDelHaz: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-desgarro-y-doble-bufer',
    titulo: 'La lectura no espera',
    resumen:
      'Un monitor lee la memoria línea a línea y un programa la cambia a la vez. Se dibuja de cuatro maneras y se cuentan los cortes, los bytes y la espera.',
    representa: [
      'El monitor lee una línea en cada turno y, al llegar abajo, tarda unos turnos en volver arriba.',
      'En cada turno el programa escribe antes de que se lea la línea, y le caben unos bytes contados.',
      'Con dos páginas, el programa que espera se queda parado hasta que se acaba la imagen que se está leyendo.',
    ],
    omite: [
      'La pantalla tiene 8 líneas de 24 bytes, y no 200 de 320. La figura es siempre el mismo rectángulo.',
      'Dentro de una línea no hay cortes, porque se lee y se escribe entera.',
      'Dibujar en la RAM no gasta turnos. Solo cuenta lo que se lleva a la tarjeta.',
      'Sin esperar, la página cambia en el acto. Un VGA solo mira qué página toca una vez por imagen.',
    ],
    fuentes: [
      { recurso: ABRASH, lugar: 'cap. 23, «Page Flipping»' },
      { recurso: ABRASH, lugar: 'cap. 45, «Dirty-Rectangle Animation»' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'en-la-que-se-ve',
      titulo: 'Dibujar en la que se ve',
      invitacion:
        'El programa cambia la figura de sitio en la misma memoria que lee el monitor. Avanza turno a turno y mira qué línea escribe cada uno.',
      configuracion: { manera: 'directo', rapidez: 3, cuentas: 3 },
      horizonte: hastaAcabar(4),
      prediccion: {
        segun: 'esta-historia',
        hastaElHorizonte: true,
        pregunta: '¿Cuántas de las cuatro primeras imágenes salen enteras?',
        opciones: ENTERAS,
        correcta: ([{ estado }]) => estado.imagenes - estado.partidas,
        explicacion: ([{ estado }]) =>
          `De ${estado.imagenes} imágenes salen partidas ${estado.partidas}. El programa no mira por dónde va la lectura. Unas veces la alcanza en mitad de la figura, y otras, fuera de ella, y entonces no se nota.`,
      },
      fotogramas: [3, 5, 8, 38],
    },
    {
      id: 'dos-paginas',
      titulo: 'Esperar o no esperar',
      invitacion:
        'Los dos dibujan en la página que no se ve. El de la derecha cambia en cuanto acaba, y el otro espera a que el monitor termine la imagen.',
      configuracion: { manera: 'paginas', rapidez: 3, cuentas: 3 },
      comparar: {
        rotulos: ['Esperando', 'Sin esperar'],
        configuracion: { manera: 'paginas-sin-esperar', rapidez: 3, cuentas: 3 },
      },
      horizonte: hastaAcabar(3),
      fotogramas: [6, 8, 18, 28],
    },
    {
      id: 'por-un-turno',
      titulo: 'Un turno de más',
      invitacion:
        'Los dos usan dos páginas y esperan. El de la derecha tarda un turno más en las cuentas de cada imagen.',
      configuracion: { manera: 'paginas', rapidez: 1, cuentas: 2 },
      comparar: {
        rotulos: ['Dos turnos de cuentas', 'Tres turnos'],
        configuracion: { manera: 'paginas', rapidez: 1, cuentas: 3 },
      },
      horizonte: hastaAcabar(8),
      prediccion: {
        segun: 'las-dos-historias',
        hastaElHorizonte: true,
        pregunta: '¿Cuántas imágenes distintas deja puestas cada programa mientras el monitor acaba ocho?',
        opciones: PUESTAS,
        correcta: ([corto, largo]) => {
          const [uno, otro] = [corto.estado.acabadas, largo.estado.acabadas];
          return uno === otro ? (uno === 7 ? 0 : 3) : otro === uno - 1 ? 1 : 2;
        },
        explicacion: ([corto, largo]) =>
          `${corto.estado.acabadas} y ${largo.estado.acabadas}. El segundo acaba cuando el cambio ya ha pasado y tiene que esperar al siguiente. Pasa parado ${largo.estado.parado} turnos y cada imagen suya se ve dos veces.`,
      },
      fotogramas: [10, 20, 38, 78],
    },
    {
      id: 'solo-lo-que-cambia',
      titulo: 'Copiar solo lo que cambia',
      invitacion:
        'Los dos escriben en la única página que hay. El de la izquierda lleva la imagen entera y el otro, el rectángulo en el que se ha movido la figura.',
      configuracion: { manera: 'directo', rapidez: 2, cuentas: 4 },
      comparar: {
        rotulos: ['Entera', 'Rectángulos sucios'],
        configuracion: { manera: 'sucios', rapidez: 2, cuentas: 4 },
      },
      horizonte: hastaAcabar(3),
      fotogramas: [5, 8, 18, 28],
    },
    {
      id: 'libre',
      titulo: 'A tu manera',
      invitacion:
        'Elige cómo dibuja el programa, lo rápido que escribe y lo que tarda en las cuentas. Busca la manera de que no salga ningún corte.',
      configuracion: { manera: 'directo', rapidez: 3, cuentas: 3 },
      horizonte: hastaAcabar(5),
      fotogramas: [8, 28, 48],
    },
  ],
};

export default registrar(mesaDelHaz);
