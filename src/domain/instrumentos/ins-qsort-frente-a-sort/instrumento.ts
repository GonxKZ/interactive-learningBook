import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { fotoDe } from './foto.ts';
import { motor } from './motor.ts';
import { CON_CINCO_MILLONES } from './ordenar.ts';
import { enFila } from './textos.ts';

const NORMA = '04-especificacion-2024-wg14-c23-n3220';
const CASILLAS = [1, 2, 4, 8] as const;
const BYTES = { int: 4, double: 8 } as const;

const enMillones = (cuantas: number): number => Math.round(cuantas / 1_000_000);

export const mesaDeNotas: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-qsort-frente-a-sort',
    titulo: '`qsort` y `std::sort`',
    resumen:
      'Las ocho notas del principio, ordenadas pareja a pareja. `qsort` sale a preguntar a tu función y le pasa dos direcciones. `std::sort` compara sin salir. Se ve qué lee cada vez quien compara y qué contesta.',
    representa: [
      'Las parejas que comparan la `qsort` de glibc 2.43 y el `std::sort` de GCC 15.2 con ocho elementos, en su orden.',
      'Qué bytes lee la función que toma las notas por `double`, con un cero detrás de la última.',
      'Que `std::sort` no llama a ninguna función si la comparación es un `<`.',
    ],
    omite: [
      'Lo que se hace con más de dieciséis elementos. `std::sort` empieza entonces partiendo el array.',
      'Lo que hay de verdad detrás del array, que puede ser cualquier cosa.',
      'Las máquinas que guardan los bytes al revés, donde el `double` sería otro.',
    ],
    fuentes: [{ recurso: NORMA, lugar: '§7.24.5.2' }],
  },
  motor,
  escenarios: [
    {
      id: 'una-direccion-sin-tipo',
      titulo: 'Una dirección sin tipo',
      invitacion:
        '`qsort` le pasa a la función la dirección de dos notas. En una historia las lee como `int`, que es lo que son, y en la otra como `double`. Mira qué casillas coge cada vez.',
      configuracion: { manera: 'qsort-double', lista: 'las-del-programa' },
      comparar: {
        rotulos: ['Como `double`', 'Como `int`'],
        configuracion: { manera: 'qsort', lista: 'las-del-programa' },
      },
      horizonte: 18,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántas casillas coge en cada dirección la que las toma por `double`?',
        opciones: ['Una', 'Dos', 'Cuatro', 'Las ocho'],
        correcta: ([, { estado }]) =>
          CASILLAS.findIndex(
            (cuantas) => cuantas * BYTES[estado.manera === 'qsort' ? 'int' : 'double'] === BYTES.double,
          ),
        explicacion: ([conDouble, conInt]) =>
          `Dos. Un \`double\` ocupa ${BYTES.double} bytes y una nota, ${BYTES.int}. Se lleva la suya y la de detrás, que además es la que más pesa en el número. Por eso acaban en ${enFila(fotoDe(conDouble.estado).array)}, y no en ${enFila(fotoDe(conInt.estado).array)}.`,
      },
      fotogramas: [0, 1, 2, 5, 9, 15, 16],
    },
    {
      id: 'quien-compara-mas',
      titulo: 'Quién compara más',
      invitacion:
        '`std::sort` ha tardado menos de la mitad. Aquí están las dos con las ocho notas del principio. Sigue unas cuantas parejas y fíjate en qué hace cada una para compararlas.',
      configuracion: { manera: 'sort', lista: 'las-del-programa' },
      comparar: {
        rotulos: ['`std::sort`', '`qsort`'],
        configuracion: { manera: 'qsort', lista: 'las-del-programa' },
      },
      horizonte: 23,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuál de las dos hace más comparaciones?',
        opciones: ['`qsort`', '`std::sort`', 'Las dos, las mismas'],
        correcta: ([conSort, conQsort]) => {
          const [suyas, otras] = [fotoDe(conSort.estado), fotoDe(conQsort.estado)];
          if (suyas.comparaciones === otras.comparaciones) return 2;
          return suyas.comparaciones > otras.comparaciones ? 1 : 0;
        },
        explicacion: ([conSort, conQsort]) =>
          `\`std::sort\` hace ${fotoDe(conSort.estado).comparaciones} y \`qsort\`, ${fotoDe(conQsort.estado).comparaciones}. Con los cinco millones de antes pasa lo mismo, ${enMillones(CON_CINCO_MILLONES.sort)} millones frente a ${enMillones(CON_CINCO_MILLONES.qsort)}. Lo que se ahorra son las llamadas, que en \`qsort\` son una por comparación.`,
      },
      fotogramas: [0, 1, 2, 6, 10, 16, 23],
    },
    {
      id: 'tus-notas',
      titulo: 'Con otras notas',
      invitacion:
        'Elige quién ordena y cómo llegan las notas. Con las que ya están en orden, mira cuántas veces pregunta cada una y qué les hace la que las lee de dos en dos.',
      configuracion: { manera: 'qsort-double', lista: 'en-orden' },
      horizonte: 23,
      fotogramas: [0, 1, 2, 7, 13, 14],
    },
  ],
};

export default registrar(mesaDeNotas);
