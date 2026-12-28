import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { dondeEsta, TOPE } from './tablas.ts';

/** Las cinco que encuentran sitio en el programa del capítulo. */
const LAS_CINCO: Configuracion = { casillas: 6, dentro: [11, 21, 12, 31, 22], guion: [32] };

const LA_QUE_CABE = 42;

export const mesaDelCuco: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-cuco-expulsiones',
    titulo: 'Dos nidos para cada clave',
    resumen:
      'Dos tablas en las que cada clave tiene una casilla en una y otra casilla en la otra. La que llega se queda el sitio y echa a la que estuviera.',
    representa: [
      'La clave nueva entra siempre por la primera tabla. Quien sale va a su casilla de la otra tabla, y si hay alguien lo echa también.',
      'Las claves que se disputan casillas forman un grupo, y caben mientras no haya más claves que casillas.',
      'A las doce expulsiones seguidas se deja de probar, como en el programa del capítulo.',
    ],
    omite: [
      'Las casillas salen de las dos cifras de la clave, para poder seguirlas de cabeza. Una tabla de verdad usa dos funciones de hash.',
      'Cuando no caben, el programa sacaría otras dos funciones y volvería a meter todas las claves. Aquí se queda parado.',
      'Con diez casillas por tabla suelen entrar bastantes más claves de la mitad. En tablas grandes el corte está en la mitad y es brusco.',
    ],
    fuentes: [
      { recurso: 'pagh-rodler-2004-cuckoo', lugar: 'resumen de Charles Chen, pp. 1 y 2' },
      { recurso: 'mit-6851-lec10', lugar: '§6, pp. 7 a 9' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'la-sexta',
      titulo: 'Con cinco dentro, llega la sexta',
      invitacion:
        'Las tablas llevan ya las cinco claves del programa. La 32 y la 42 entran por la misma casilla. Sigue a la que está en el aire.',
      configuracion: LAS_CINCO,
      comparar: {
        rotulos: ['Llega la 32', 'Llega la 42'],
        configuracion: { ...LAS_CINCO, guion: [LA_QUE_CABE] },
      },
      horizonte: TOPE + 1,
      fotogramas: [0, 2, 13],
      prediccion: {
        pregunta: `¿Dónde acaba la ${LA_QUE_CABE}?`,
        opciones: [
          'En ningún sitio, igual que la 32',
          'En la primera tabla, que es por donde entra',
          'En la segunda, porque a ella también la echan',
        ],
        segun: 'las-dos-historias',
        correcta: ([, { estado }]) => {
          const sitio = dondeEsta(estado.tablas, LA_QUE_CABE);
          return sitio === null ? 0 : sitio.tabla + 1;
        },
        explicacion: ([una, otra]) =>
          `La ${LA_QUE_CABE} echa a la 22, y las expulsiones dan la vuelta al grupo hasta volver a su casilla. Le toca salir a ella, y en la segunda tabla la suya está vacía. Han sido ${otra.estado.expulsiones} expulsiones. Las dos casillas de la 32 ya eran del grupo, que estaba lleno, y el programa se rinde a las ${una.estado.expulsiones}.`,
      },
    },
    {
      id: 'libre',
      titulo: 'Mete las que quieras',
      invitacion:
        'Toca una casilla de cada tabla para elegir la clave, y métela. Fíjate en el grupo más grande antes de elegir la siguiente.',
      configuracion: { casillas: 10, dentro: [11, 53], guion: [21, 85] },
      horizonte: 80,
      fotogramas: [0, 5],
    },
  ],
};

export default registrar(mesaDelCuco);
