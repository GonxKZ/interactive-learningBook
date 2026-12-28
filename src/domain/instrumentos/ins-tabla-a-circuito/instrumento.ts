/** Escribir una tabla de verdad y ver salir de ella el circuito que la hace. */
import { registrar, type Mesa } from '../../laboratorios/nucleo/motor.ts';
import { motor, puertasDe, type Accion, type Configuracion, type Estado, type Suceso } from './motor.ts';

/** Con las dieciséis filas a 1 hacen falta 68 pasos. Así queda sitio para ir cambiando filas y volver a empezar. */
const CON_FILAS_CAMBIADAS = 200;

const tramoDe = ({ elegidos }: Estado): number => Math.min(elegidos.length, 4) - 1;

export const mesaDeTablas: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-tabla-a-circuito',
    titulo: 'De la tabla al circuito',
    resumen: 'La receta que convierte cualquier tabla de verdad en puertas, y cómo se recorta lo que sobra.',
    representa: [
      'Hay un producto por cada fila que da 1, y vale 1 solo en ella.',
      'Dos productos que se diferencian en una sola entrada se juntan en uno que no la mira.',
      'De los que quedan se eligen los menos posibles, probando todas las maneras.',
    ],
    omite: [
      'Busca el menor número de productos, que no es lo mismo que el menor número de puertas. La O exclusiva sale aquí con cinco y se puede hacer con cuatro.',
      'Las puertas de más de dos entradas se hacen encadenando NAND de dos. En un chip hay NAND de tres y de cuatro.',
      'No cuenta el tiempo ni a cuántas puertas alimenta cada hilo.',
    ],
    fuentes: [
      {
        recurso: 'shannon-1938-relay-switching',
        lugar: 'p. 475, desarrollo de una función en suma de productos',
      },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'el-acarreo',
      titulo: 'El acarreo de una suma',
      invitacion:
        'El acarreo vale 1 cuando al menos dos de las tres entradas valen 1. En el cubo, cada esquina es una fila de la tabla, y se pueden juntar dos si las une una arista.',
      configuracion: { entradas: ['a', 'b', 'c'], columna: [0, 0, 0, 1, 0, 1, 1, 1] },
      horizonte: CON_FILAS_CAMBIADAS,
      fotogramas: [0, 1, 4, 6],
      prediccion: {
        pregunta: '¿Cuántos productos quedan después de juntar todo lo que se puede?',
        opciones: ['Uno', 'Dos', 'Tres', 'Los cuatro del principio'],
        segun: 'esta-historia',
        correcta: ([final]) => tramoDe(final.estado),
        explicacion: ([final]) =>
          `Quedan ${final.estado.elegidos.length}, uno por cada pareja de entradas. La fila en la que las tres valen 1 se ha usado tres veces, y no pasa nada: hacer la O de algo consigo mismo lo deja igual. El circuito baja de ${puertasDe(final.estado).receta} puertas a ${puertasDe(final.estado).simplificado}.`,
      },
    },
    {
      id: 'la-cifra-de-la-suma',
      titulo: 'La cifra de la suma no se deja simplificar',
      invitacion:
        'También tiene cuatro filas con un 1. Busca en el cubo dos que estén en la misma arista. Si no las hay, cambia una fila tocándola.',
      configuracion: { entradas: ['a', 'b', 'c'], columna: [0, 1, 1, 0, 1, 0, 0, 1] },
      horizonte: CON_FILAS_CAMBIADAS,
      fotogramas: [0, 1, 3],
    },
    {
      id: 'tu-tabla',
      titulo: 'Una tabla tuya',
      invitacion:
        'Con cuatro entradas hacen falta dos cubos, y las esquinas que están en el mismo sitio de los dos también se pueden juntar. Toca una para cambiar lo que da su fila.',
      configuracion: {
        entradas: ['a', 'b', 'c', 'd'],
        columna: [1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 1],
      },
      horizonte: CON_FILAS_CAMBIADAS,
      fotogramas: [0],
    },
  ],
};

export default registrar(mesaDeTablas);
