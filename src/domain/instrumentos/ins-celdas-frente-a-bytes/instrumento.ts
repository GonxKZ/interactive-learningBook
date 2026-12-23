import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const ritchie = (lugar: string) => ({
  recurso: '05-1993-ritchie-hopl2-development-of-c-language-pdf',
  lugar,
});

const GUARDAN = ['3 los dos', '3 y 6', '6 y 3', '6 los dos'] as const;
const CUESTAN = ['10 los dos', '15 y 10', '25 y 10', '25 los dos'] as const;

export const mesaDeLasCeldas: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-celdas-frente-a-bytes',
    titulo: 'La celda siguiente y el byte siguiente',
    resumen:
      'Recorre los mismos treinta y dos bytes con un puntero de B, que cuenta celdas, y con punteros de C de varios tipos, que cuentan bytes.',
    representa: [
      'Que en B sumar 1 a un puntero es sumar 1, y que para leer hay que convertir la celda en un byte.',
      'Que en C el puntero ya guarda un byte y sumar 1 le suma lo que mide un elemento, según su tipo.',
      'Lo que hace falta en B para sacar una letra de una palabra.',
    ],
    omite: [
      'Cada operación cuenta como una, aunque en una máquina de verdad unas cuestan más que otras.',
      'La biblioteca de B tenía una función para pedir una letra. Aquí se ve lo que tiene que hacer por dentro.',
      'Los tamaños de C son los de x86-64 con Linux. En la PDP-11, un `int` medía 2 bytes.',
    ],
    fuentes: [
      ritchie('pp. 4, 6 y 7'),
      { recurso: '05-1972-thompson-users-reference-to-b', lugar: '§8.0 y §12.0' },
      { recurso: '03-spec-2025-system-v-abi-amd64-psabi', lugar: 'figura 3.1' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'el-mismo-uno',
      titulo: 'Sumar 1 en los dos',
      invitacion:
        'Los dos punteros empiezan en el mismo sitio y los dos suman 1 después de cada lectura. Mira qué número guarda cada uno y qué tiene que hacer B antes de leer.',
      configuracion: { manera: 'b-palabra', desde: 0, cuantos: 3 },
      comparar: {
        rotulos: ['B', 'C, con `short *p`'],
        configuracion: { manera: 'short', desde: 0, cuantos: 3 },
      },
      horizonte: 12,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: 'Después de tres lecturas, ¿qué número guarda cada puntero?',
        opciones: GUARDAN,
        correcta: ([b, c]) => {
          const [uno, otro] = [b.estado.puntero, c.estado.puntero];
          return uno === otro ? (uno === 3 ? 0 : 3) : uno < otro ? 1 : 2;
        },
        explicacion: ([b, c]) =>
          `${b.estado.puntero} y ${c.estado.puntero}. Los dos señalan el mismo sitio, la celda ${b.estado.puntero}, que empieza en el byte ${c.estado.puntero}. En C el compilador ha multiplicado cada 1 por los 2 bytes de un \`short\`.`,
      },
      fotogramas: [0, 1, 3, 9],
    },
    {
      id: 'segun-el-tipo',
      titulo: 'El mismo 1 con otro tipo',
      invitacion:
        'Un puntero a letras y otro a líneas del directorio, sobre los mismos bytes. Compara a dónde los lleva el primer `p + 1`, y prueba con los otros tipos.',
      configuracion: { manera: 'char', desde: 0, cuantos: 2 },
      comparar: {
        rotulos: ['`char *p`', '`struct entrada *p`'],
        configuracion: { manera: 'entrada', desde: 0, cuantos: 2 },
      },
      horizonte: 6,
      fotogramas: [0, 1, 2, 4],
    },
    {
      id: 'letra-a-letra',
      titulo: 'Leer un nombre',
      invitacion:
        'Hay que sacar las cinco letras de «notas». B solo sabe leer palabras, y en cada una hay dos letras.',
      configuracion: { manera: 'b-letra', desde: 2, cuantos: 5 },
      comparar: {
        rotulos: ['B', 'C, con `char *p`'],
        configuracion: { manera: 'char', desde: 2, cuantos: 5 },
      },
      horizonte: 30,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántas operaciones le cuesta a cada uno?',
        opciones: CUESTAN,
        correcta: ([b, c]) => {
          const [uno, otro] = [b.estado.hechas.length, c.estado.hechas.length];
          return uno === otro ? (uno === 10 ? 0 : 3) : uno === 15 ? 1 : 2;
        },
        explicacion: ([b, c]) =>
          `${b.estado.hechas.length} y ${c.estado.hechas.length}. En B, por cada letra hay que ver en qué celda está, convertir la celda en un byte, leer la palabra y quedarse con la mitad. En C se lee el byte.`,
      },
      fotogramas: [0, 2, 5, 10],
    },
    {
      id: 'el-tipo-que-no-es',
      titulo: 'Un tipo que no es',
      invitacion:
        'Se declara `int *p` y se señala una línea del directorio, donde hay un número de dos bytes y catorce letras. Mira lo que se lee.',
      configuracion: { manera: 'int', desde: 0, cuantos: 3 },
      horizonte: 8,
      fotogramas: [0, 1, 3, 5],
    },
  ],
};

export default registrar(mesaDeLasCeldas);
