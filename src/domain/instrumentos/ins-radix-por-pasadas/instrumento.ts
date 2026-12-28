import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { COMO_LLEGAN, conTresCifras, enOrdenPor } from './reparto.ts';

const DEL_CAPITULO: Configuracion = { numeros: COMO_LLEGAN, cifras: [0, 1, 2], desdeElPrimero: true };
/** Contar, sumar y colocar los ocho, tres veces. */
const PASOS = 3 * (2 + COMO_LLEGAN.length);

const ordenada = ({ de }: Estado): boolean => enOrdenPor(de, [0, 1, 2]);
const escrita = ({ de }: Estado): string => de.map(conTresCifras).join(', ');

export const mesaDelRadix: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-radix-por-pasadas',
    titulo: 'Repartir por una cifra cada vez',
    resumen:
      'Ocho números de tres cifras que se ordenan sin compararlos. Se reparten por una cifra, luego por otra y luego por la última.',
    representa: [
      'Cada reparto son los tres bucles del programa del capítulo. Se cuenta, se suma lo que va antes de cada montón y se coloca.',
      'Como se coloca desde el primero, los que tienen la misma cifra quedan en el orden en que estaban.',
      'Si se empieza por las centenas, o si se coloca desde el último, los repartos de después deshacen lo que habían hecho los de antes.',
    ],
    omite: [
      'Son diez montones, uno por cifra decimal. El programa reparte por bytes y tiene 256.',
      'Contar y sumar se dan en un solo paso, aunque en el programa cada uno es un bucle entero.',
      'No se cuentan las líneas de la caché, que con 256 montones importan.',
    ],
    fuentes: [{ recurso: 'mehlhorn-sanders-2007-toolbox', lugar: 'pp. 116 y 117' }],
  },
  motor,
  escenarios: [
    {
      id: 'por-donde-se-empieza',
      titulo: 'Por las unidades o por las centenas',
      invitacion:
        'Los ocho números del capítulo, repartidos en los dos órdenes. Mira cómo queda la lista al acabar cada reparto.',
      configuracion: DEL_CAPITULO,
      comparar: {
        rotulos: ['Unidades primero', 'Centenas primero'],
        configuracion: { ...DEL_CAPITULO, cifras: [2, 1, 0] },
      },
      horizonte: PASOS,
      fotogramas: [0, 10, 20, 30],
      prediccion: {
        pregunta: '¿Cómo queda la lista que se reparte primero por las centenas?',
        opciones: [
          'En orden, igual que la otra',
          'En orden de mayor a menor',
          'En orden solo por las unidades',
        ],
        segun: 'las-dos-historias',
        correcta: ([, { estado }]) =>
          ordenada(estado) ? 0 : enOrdenPor(estado.de.toReversed(), [0, 1, 2]) ? 1 : 2,
        explicacion: ([una, otra]) =>
          `Queda ${escrita(otra.estado)}. El último reparto manda sobre los demás, y aquí ha sido el de las unidades. En la otra ha sido el de las centenas, y los empates los habían dejado resueltos los dos de antes. Queda ${escrita(una.estado)}.`,
      },
    },
    {
      id: 'los-empates',
      titulo: 'De izquierda a derecha o al revés',
      invitacion:
        'Las dos historias reparten por las mismas cifras. En la segunda, al colocar se empieza por el último de la lista. Fíjate en los que empatan.',
      configuracion: DEL_CAPITULO,
      comparar: {
        rotulos: ['Desde el primero', 'Desde el último'],
        configuracion: { ...DEL_CAPITULO, desdeElPrimero: false },
      },
      horizonte: PASOS,
      fotogramas: [10, 20, 30],
    },
  ],
};

export default registrar(mesaDelRadix);
