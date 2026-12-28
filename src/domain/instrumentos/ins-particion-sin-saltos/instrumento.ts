import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { DEL_CAPITULO, VEINTE } from './lista.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const CON_SALTO: Configuracion = {
  ...{ manera: 'con-salto', numeros: DEL_CAPITULO, orden: 'como-viene' },
  pivote: 30,
};
const CON_VEINTE: Configuracion = {
  ...{ manera: 'lomuto', numeros: VEINTE, orden: 'como-viene' },
  pivote: 7,
};

export const mesaDeLaParticion: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-particion-sin-saltos',
    titulo: 'Partir una lista',
    resumen:
      'Tres maneras de poner a un lado los números menores que uno elegido. Se cuentan las comparaciones, los intercambios y las veces que se falla al adivinar.',
    representa: [
      'Las dos particiones de Lomuto y la de Hoare hacen los mismos cambios, y en el mismo orden, que los programas del capítulo.',
      'La que no salta cambia dos números en cada vuelta, y lo que avanza o no es la cuenta de los menores.',
      'El adivino es un contador de dos bits. Con la lista mezclada falla la mitad de las veces, y con una en orden casi nunca.',
    ],
    omite: [
      'Un procesador de verdad mira también lo que pasó en los saltos anteriores. Con los doce del capítulo, que van casi uno sí y uno no, podría acabar acertando. Con números al azar no le sirve de nada.',
      'El pivote lo eliges tú, y antes de empezar se pone donde lo busca cada programa, al final o en medio. Por eso, con la lista en orden, Hoare todavía puede hacer un cambio.',
      'Los dedos de Hoare también saltan según lo que encuentran, y fallan. Aquí solo se cuentan los fallos de Lomuto.',
      'No se cuenta el tiempo. Cuántas instrucciones y cuántos fallos hay por cada mil números está medido en el capítulo.',
    ],
    fuentes: [{ recurso: 'slotin-2022-alg13-branchless_programming', lugar: '«Predication»' }],
  },
  motor,
  escenarios: [
    {
      id: 'con-y-sin-salto',
      titulo: 'La misma lista, con salto y sin él',
      invitacion:
        'Los números del capítulo, con el 30 de pivote. Debajo de cada uno se apunta si se ha cambiado y si el adivino ha fallado.',
      configuracion: CON_SALTO,
      comparar: {
        rotulos: ['Con salto', 'Sin salto'],
        configuracion: { ...CON_SALTO, manera: 'sin-salto' },
      },
      horizonte: DEL_CAPITULO.length,
      fotogramas: [0, 6, 12],
      prediccion: {
        pregunta: '¿Con cuántos de los once números que se comparan falla el adivino?',
        opciones: [
          'Con ninguno',
          'Con dos o tres, mientras aprende',
          'Con seis, más de la mitad',
          'Con los once',
        ],
        segun: 'las-dos-historias',
        correcta: ([{ estado }]) =>
          estado.fallos === 0 ? 0 : estado.fallos < 5 ? 1 : estado.fallos < estado.comparaciones ? 2 : 3,
        explicacion: ([una, otra]) =>
          `Falla en ${una.estado.fallos}, y son justo los ${una.estado.izquierda} menores. Van casi uno sí y uno no con los mayores, y cuando llega uno el adivino ya ha vuelto a apostar que no. La que no salta no tiene nada que adivinar, y a cambio hace ${otra.estado.intercambios} intercambios donde la otra hace ${una.estado.intercambios}.`,
      },
    },
    {
      id: 'lomuto-y-hoare',
      titulo: 'Cuántos se cambian de sitio',
      invitacion:
        'Veinte números y dos maneras de partirlos. Elige la lista y cuántos son menores que el pivote, y compara los intercambios.',
      configuracion: CON_VEINTE,
      comparar: {
        rotulos: ['Lomuto', 'Hoare'],
        configuracion: { ...CON_VEINTE, manera: 'hoare' },
      },
      horizonte: VEINTE.length,
      fotogramas: [0, 20],
    },
  ],
};

export default registrar(mesaDeLaParticion);
