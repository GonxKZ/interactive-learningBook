import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '../../laboratorios/nucleo/motor.ts';
import { absoluto, comparar, dividir } from '../../numeros/racional.ts';
import type { Racional } from '../../numeros/racional.ts';
import { decimal, errorFinal, exactoDe, guardadoDe, porcentaje } from './lectura.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const GOLDBERG = { a: '1,22', b: '3,34', c: '2,28', cifras: 3 } as const;
const OPERACIONES_Y_COMPARAR = 5;

const restaDe = ({ estado }: Final<Estado>): string => {
  const guardado = guardadoDe(estado, 'resta');
  return guardado === null ? '' : decimal(guardado);
};
const relativoDe = ({ estado }: Final<Estado>): Racional =>
  dividir(errorFinal(estado), absoluto(exactoDe(estado)));
const enPorcentaje = ({ estado }: Final<Estado>): string => porcentaje(errorFinal(estado), exactoDe(estado));

export const mesaDeLaCancelacion: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-cancelacion',
    titulo: 'Restar dos números parecidos',
    resumen:
      'Calcula b² − 4ac con pocas cifras y mira cómo la resta anula las que coinciden y deja a la vista los errores de los productos.',
    representa: [
      'Las cuatro operaciones de la cuenta, cada una redondeada al número más cercano y con los empates a la cifra par.',
      'Qué cifras se anulan al restar y cuáles son ceros puestos para completar el formato.',
    ],
    omite: [
      'La base dos. Con decimales se puede seguir a mano, y en un `float` pasa lo mismo con 24 cifras binarias.',
      'El error que ya trajeran a, b y c. La cuenta los da por exactos.',
      'La FMA, que haría una de las multiplicaciones y la resta con un solo redondeo.',
    ],
    fuentes: [
      { recurso: 'goldberg-1991-floating-point', lugar: '«Cancellation», p. 180' },
      { recurso: 'kahan-1997-ieee754-status', lugar: 'p. 15' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'goldberg',
      titulo: 'El ejemplo de Goldberg',
      invitacion:
        'Avanza operación a operación y fíjate en las cifras que se anulan. Después cambia c por 2,00 y repite la cuenta.',
      configuracion: GOLDBERG,
      horizonte: OPERACIONES_Y_COMPARAR,
      fotogramas: [0, 3, 5],
    },
    {
      id: 'productos-lejanos',
      titulo: 'Productos que no se parecen',
      invitacion:
        'A la derecha solo cambia c. El primer producto es el mismo en las dos, con el mismo error.',
      configuracion: GOLDBERG,
      comparar: { rotulos: ['Con c = 2,28', 'Con c = 2,00'], configuracion: { ...GOLDBERG, c: '2,00' } },
      horizonte: OPERACIONES_Y_COMPARAR,
      fotogramas: [0, 4, 5],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿En cuál de las dos es mayor el error relativo del resultado?',
        opciones: ['Con c = 2,28', 'Con c = 2,00', 'Es el mismo en las dos'],
        correcta: ([cerca, lejos]) => [2, 0, 1].at(comparar(relativoDe(cerca), relativoDe(lejos))) ?? 2,
        explicacion: ([cerca, lejos]) =>
          `Con c = 2,28 es del ${enPorcentaje(cerca)} y con c = 2,00, del ${enPorcentaje(lejos)}. Los productos traen errores de centésimas en las dos, pero en una el resultado también es de centésimas.`,
      },
    },
    {
      id: 'una-cifra-mas',
      titulo: 'La misma cuenta con una cifra más',
      invitacion: 'La máquina de la derecha guarda cuatro cifras.',
      configuracion: GOLDBERG,
      comparar: { rotulos: ['Tres cifras', 'Cuatro cifras'], configuracion: { ...GOLDBERG, cifras: 4 } },
      horizonte: OPERACIONES_Y_COMPARAR,
      fotogramas: [0, 3, 5],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Qué da la cuenta con cuatro cifras, si lo exacto es 0,0292?',
        opciones: ['0,0292', '0,03', '0,1'],
        correcta: ([, cuatro]) => ['0,0292', '0,03', '0,1'].indexOf(restaDe(cuatro)),
        explicacion: ([tres, cuatro]) =>
          `Da ${restaDe(cuatro)}, en lugar de ${restaDe(tres)}. Los productos se guardan con una cifra más, pero sus tres primeras son iguales y se anulan. Del resultado solo queda una cifra buena.`,
      },
    },
    {
      id: 'libre',
      titulo: 'A tu aire',
      invitacion: 'Cambia los tres números y las cifras de la máquina. Prueba con dos productos iguales.',
      configuracion: { a: '1,01', b: '2,01', c: '1', cifras: 3 },
      horizonte: OPERACIONES_Y_COMPARAR,
      fotogramas: [0, 5],
    },
  ],
};

export default registrar(mesaDeLaCancelacion);
