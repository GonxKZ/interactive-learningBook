import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { noSeGuardan } from './niveles.ts';

const CUANTAS = ['1', '2', '4', '10'] as const;
const cuantasQuedan = ({ lectura: { definiciones } }: Estado): number => definiciones.length;
/** Las que de verdad hay que dejar en la memoria mientras se calcula lo demás. */
const guardadas = ({ lectura: { definiciones } }: Estado): number =>
  definiciones.length - 1 - noSeGuardan(definiciones).length;

export const mesaDelAnalisisDeNiveles: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-analisis-de-niveles-fortran',
    titulo: 'El análisis de niveles de FORTRAN I',
    resumen:
      'Una fórmula se lee una vez, de izquierda a derecha, y sale una lista de cuentas pequeñas en el orden en que hay que hacerlas.',
    representa: [
      'Los paréntesis que se ponen delante de cada término y de cada factor, con una cantidad nueva por cada uno.',
      'Que las cantidades que solo copian a otra se quitan, de la última a la primera.',
      'Que un resultado recién calculado no se guarda si la suma siguiente lo necesita.',
    ],
    omite: [
      'El nivel de las funciones, que el traductor de verdad también tenía.',
      'Los cambios de orden entre operaciones del mismo nivel y las cuentas repetidas, que el artículo menciona sin enseñarlos.',
      'Lo que pasa cuando el resultado recién calculado lo pide un producto. El artículo solo cuenta el caso de la suma.',
    ],
    fuentes: [{ recurso: '05-1957-backus-fortran-automatic-coding-system', lugar: 'p. 192 y 193' }],
  },
  motor,
  escenarios: [
    {
      id: 'la-del-articulo',
      titulo: 'La fórmula del artículo',
      invitacion:
        'Avanza trozo a trozo y mira en qué línea cae cada letra. Cuando la fórmula se acabe, empieza la limpieza.',
      configuracion: { formula: 'A + B**C*(E+F)' },
      horizonte: 40,
      prediccion: {
        segun: 'esta-historia',
        pregunta:
          '¿Cuántas de las diez cantidades que salen al leerla quedan después de quitar las que solo copian?',
        opciones: CUANTAS,
        correcta: ([{ estado }]) => CUANTAS.findIndex((cuantas) => cuantas === String(cuantasQuedan(estado))),
        explicacion: ([{ estado }]) =>
          `Quedan ${cuantasQuedan(estado)}, una por cada operación. Las demás eran paréntesis con una sola cosa dentro. Al calcularlas hay que guardar ${guardadas(estado)}, porque u3 llega a la última suma recién salida.`,
      },
      fotogramas: [0, 5, 11, 17],
    },
    {
      id: 'libre',
      titulo: 'Tu fórmula',
      invitacion:
        'Escribe otra, con nombres en mayúsculas de hasta seis letras y los signos `+`, `-`, `*`, `/` y `**`. Busca una que obligue a guardar muchas cantidades y otra que no obligue a guardar ninguna.',
      configuracion: { formula: 'A*B + C*D + E*F' },
      horizonte: 90,
      fotogramas: [0, 11, 17],
    },
  ],
};

export default registrar(mesaDelAnalisisDeNiveles);
