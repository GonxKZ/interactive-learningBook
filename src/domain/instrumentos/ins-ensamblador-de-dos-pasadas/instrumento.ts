import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { DOBLE, PRODUCTO, PRODUCTO_QUE_BORRA } from './programas.ts';

/** Cuántos números de la segunda lista ya no son los de la primera, sin contar los que se han añadido delante. */
const cambiados = (antes: Estado, ahora: Estado): number => {
  const nuevas = ahora.traducidas.length - antes.traducidas.length;
  return antes.traducidas.filter(({ numero }, lugar) => ahora.traducidas[lugar + nuevas]?.numero !== numero)
    .length;
};
const CAMBIOS = ['Ninguno', '2', '8', '14'] as const;
const MARCAS = ['Los cinco', 'Los tres primeros', 'El último', 'Ninguno'] as const;

export const mesaDelEnsamblador: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-ensamblador-de-dos-pasadas',
    titulo: 'Un ensamblador de dos pasadas',
    resumen:
      'Lee el programa dos veces, una para saber en qué celda cae cada nombre y otra para traducir, y después lo carga a partir de la celda que se le diga.',
    representa: [
      'Que hacen falta dos pasadas porque un nombre se puede usar antes de saber dónde está.',
      'Que cada línea da un número, así que el programa sigue siendo el de la máquina.',
      'Que para poner el programa en otro sitio basta con saber qué números llevan dentro una dirección.',
    ],
    omite: [
      'Los nombres que están en otro archivo. Aquí todos tienen que estar en el mismo texto.',
      'Las macros y las demás órdenes que un ensamblador de verdad atiende por su cuenta.',
      'Que también se puede hacer en una pasada, si se apuntan los huecos y se vuelve a rellenarlos.',
    ],
    fuentes: [
      { recurso: '05-1978-backus-hopl1-history-of-fortran', lugar: '§1.1, p. 165' },
      { recurso: '05-1957-backus-fortran-automatic-coding-system', lugar: 'p. 191' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'dos-pasadas',
      titulo: 'De los nombres a los números',
      invitacion:
        'En la línea 8 se nombra a «fin», que está dos líneas más abajo. Mira cuándo se sabe en qué celda cae.',
      configuracion: { lineas: PRODUCTO_QUE_BORRA },
      horizonte: 40,
      fotogramas: [0, 11, 16, 25],
    },
    {
      id: 'una-orden-mas',
      titulo: 'Las dos órdenes que faltaban',
      invitacion:
        'A la derecha está el programa como salió la primera vez. A la izquierda, con dos órdenes más por delante. Compara los números que salen.',
      configuracion: { lineas: PRODUCTO_QUE_BORRA },
      comparar: { rotulos: ['Con las dos órdenes', 'Sin ellas'], configuracion: { lineas: PRODUCTO } },
      horizonte: 40,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta:
          'Has escrito dos líneas y no has tocado ninguna de las catorce que había. ¿Cuántos de sus catorce números salen distintos?',
        opciones: CAMBIOS,
        correcta: ([conEllas, sinEllas]) =>
          CAMBIOS.indexOf(
            cambiados(sinEllas.estado, conEllas.estado) === 0
              ? 'Ninguno'
              : (CAMBIOS.find((n) => n === String(cambiados(sinEllas.estado, conEllas.estado))) ?? 'Ninguno'),
          ),
        explicacion: ([conEllas, sinEllas]) =>
          `Cambian ${cambiados(sinEllas.estado, conEllas.estado)}, los que llevan dentro el nombre de una celda. Todas las celdas se han corrido dos lugares, y el ensamblador ha vuelto a hacer la cuenta con todas. Los otros son HALT y los cinco datos.`,
      },
      fotogramas: [0, 16, 32],
    },
    {
      id: 'a-partir-de-otra-celda',
      titulo: 'El mismo programa, en la celda 8',
      invitacion:
        'Son cinco números. Fíjate en cuáles llevan marca y en qué les pasa al cargarlos desde la celda 8.',
      configuracion: { lineas: DOBLE, base: 8 },
      horizonte: 20,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Qué números cambian al cargarlo desde la celda 8 y no desde la 0?',
        opciones: MARCAS,
        correcta: ([{ estado }]) => {
          const cuales = estado.traducidas.flatMap(({ marca }, lugar) => (marca ? [lugar] : []));
          if (cuales.length === 0) return 3;
          if (cuales.length === estado.traducidas.length) return 0;
          return cuales.join() === '0,1,2' ? 1 : 2;
        },
        explicacion: ([{ estado }]) =>
          `Los que llevan marca. En la memoria queda ${estado.cargadas.join(', ')}. El 21 es un dato y sigue siendo 21, y HALT no mira ninguna celda.`,
      },
      fotogramas: [0, 5, 10, 15],
    },
  ],
};

export default registrar(mesaDelEnsamblador);
