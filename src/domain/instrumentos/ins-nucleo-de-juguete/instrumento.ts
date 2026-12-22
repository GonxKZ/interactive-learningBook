import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { cadenasDeSumas, dosLecturas } from './programas.ts';

const cuatroCadenas: Configuracion = {
  programa: cadenasDeSumas(4, 40),
  ancho: 6,
  ventana: 32,
  unidades: { suma: 4, multiplicacion: 1, lectura: 3 },
  retiro: 8,
};

/** Ciclos que espera cada una de las dos lecturas. */
const LENTA = 40;
/** Sumas sueltas entre la primera lectura y la segunda. */
const ENTRE_MEDIAS = 12;

export const mesaDelNucleo: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-nucleo-de-juguete',
    titulo: 'Un núcleo que se puede cambiar',
    resumen:
      'Un programa corto pasa por un núcleo pequeño, y se ve qué espera cada instrucción: un dato, una unidad o sitio para entrar.',
    representa: [
      'Que se entra y se retira en el orden del programa, y que en medio cada instrucción empieza cuando tiene sus datos y una unidad.',
      'Que una instrucción terminada ocupa su sitio en la ventana hasta que se retiran las de delante.',
      'Que las unidades están segmentadas y pueden empezar una operación nueva en cada ciclo.',
    ],
    omite: [
      'Las etapas de antes de la ventana. Aquí las instrucciones llegan ya decodificadas y renombradas.',
      'La cola de cada grupo de unidades. Aquí hay una sola para todas, tan grande como la ventana.',
      'Los registros físicos, que se dan por sobrados, y los saltos.',
      'La fusión de dos instrucciones en una sola entrada.',
    ],
    fuentes: [
      { recurso: 'mutlu-eth-2021-lec15b-ooo', lugar: 'diap. 68' },
      { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.10.1 a §2.10.3, págs. 33 y 34' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'cuatro-cadenas',
      titulo: 'Cuatro cadenas de sumas',
      invitacion:
        'Compara cuántas se quedan sin unidad en cada historia y cuántas esperan un dato. Las dos ejecutan el mismo programa.',
      configuracion: cuatroCadenas,
      comparar: {
        rotulos: ['Cuatro unidades de suma', 'Dos'],
        configuracion: { ...cuatroCadenas, unidades: { ...cuatroCadenas.unidades, suma: 2 } },
      },
      horizonte: 60,
      fotogramas: [0, 3, 8],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: 'Con la mitad de unidades de suma, ¿cuánto tarda el programa?',
        opciones: ['Lo mismo', 'Más, pero menos de la mitad más', 'Entre la mitad más y el doble'],
        correcta: ([cuatro, dos]) => {
          const veces = dos.estado.ciclo / cuatro.estado.ciclo;
          if (veces === 1) return 0;
          return veces < 1.5 ? 1 : 2;
        },
        explicacion: ([cuatro, dos]) =>
          `Con cuatro unidades acaba en el ciclo ${cuatro.estado.ciclo}, y con dos, en el ${dos.estado.ciclo}. Hay cuatro sumas que se podrían hacer en cada ciclo, una por cadena, y con dos unidades solo empiezan dos. No llega al doble porque entrar y retirarse lleva los mismos ciclos en las dos.`,
      },
    },
    {
      id: 'la-ventana-justa',
      titulo: 'Dos lecturas lentas y una ventana pequeña',
      invitacion:
        'Cambia el tamaño de la ventana y busca el menor con el que las dos lecturas se esperan a la vez.',
      configuracion: {
        programa: dosLecturas(ENTRE_MEDIAS, LENTA),
        ancho: 4,
        ventana: 8,
        unidades: { suma: 4, multiplicacion: 1, lectura: 3 },
        retiro: 8,
      },
      horizonte: 120,
      fotogramas: [0, 6, 46],
    },
  ],
};

export default registrar(mesaDelNucleo);
