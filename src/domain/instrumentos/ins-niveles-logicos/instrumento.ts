/** Un mensaje que cruza un cable con ruido, con puertas que lo reparan o sin ellas. */
import { registrar, type Mesa } from '../../laboratorios/nucleo/motor.ts';
import { cuantasBien, motor, type Accion, type Configuracion, type Estado, type Suceso } from './motor.ts';
import { margenDe } from './niveles.ts';

const voltios = (mv: number): string => `${String(mv / 1000).replace('.', ',')} V`;

/** El 65 en binario, que es la letra A en ASCII. */
const LETRA_A = [0, 1, 0, 0, 0, 0, 0, 1];
const llegaEntero = (estado: Estado): boolean => cuantasBien(estado) === estado.mensaje.length;

const TRAMOS = 24;

/**
 * La semilla es la primera desde 1938 con la que sin puertas llegan bien seis cifras, que es lo que más se
 * repite. Con otras llegan más o menos, así que la escena dice también cuántas veces falla en mil.
 */
export const CABLE_LARGO: Configuracion = {
  niveles: 2,
  puertas: true,
  ruido: 400,
  tramos: TRAMOS,
  mensaje: LETRA_A,
  semilla: 1939,
};

/** De las semillas 0 a 999, en cuántas llega sin puertas algún error. Lo comprueba una prueba. */
export const ERRORES_EN_MIL = 926;

export const mesaDeNiveles: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-niveles-logicos',
    titulo: 'Un mensaje por un cable con ruido',
    resumen: 'Ocho cifras cruzan un cable tramo a tramo, y en cada uno el ruido mueve un poco su tensión.',
    representa: [
      'Las tensiones con dos niveles son las que garantiza el fabricante del TM4C123: sale como mucho 0,4 V para un 0 y como poco 2,4 V para un 1, y se lee 0 hasta 1,3 V y 1 desde 2,0 V.',
      'Una puerta lee la cifra que le llega y la vuelve a escribir, así que el ruido de un tramo no pasa al siguiente.',
      'Sin puertas, los desvíos de cada tramo se suman.',
    ],
    omite: [
      'El ruido de este cable reparte por igual todos los desvíos entre el máximo hacia arriba y el máximo hacia abajo. El de un cable de verdad casi siempre es pequeño y alguna vez muy grande.',
      'La salida de cada puerta es la peor que admite el fabricante. Una puerta de verdad suele dar más tensión y tiene más margen.',
      'Con más de dos niveles no se copia ningún chip: la alimentación se reparte a partes iguales y se lee el nivel más cercano.',
      'En la zona prohibida la puerta contesta al azar. Una de verdad puede además tardar más o quedarse a medias.',
    ],
    fuentes: [
      {
        recurso: 'valvano-2014-ebook-c04-digital-logic',
        lugar: '§4.1, niveles de entrada y salida del TM4C123',
      },
      { recurso: 'dive-into-systems-2020-c5-gates', lugar: '§5.3, dos tensiones para dos valores' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'con-y-sin-puertas',
      titulo: 'El mismo ruido, con puertas y sin ellas',
      invitacion:
        'Los dos cables tienen exactamente el mismo ruido. En uno hay una puerta al final de cada tramo. Sigue una sola cifra en los dos.',
      configuracion: CABLE_LARGO,
      comparar: {
        rotulos: ['Con puertas', 'Sin puertas'],
        configuracion: { ...CABLE_LARGO, puertas: false },
      },
      horizonte: TRAMOS,
      fotogramas: [0, 8, TRAMOS],
      prediccion: {
        pregunta: '¿Por qué cable llegan las ocho cifras sin un solo error?',
        opciones: [
          'Por ninguno',
          'Solo por el que tiene puertas',
          'Solo por el que no las tiene',
          'Por los dos',
        ],
        segun: 'las-dos-historias',
        correcta: ([con, sin]) => (llegaEntero(con.estado) ? 1 : 0) + (llegaEntero(sin.estado) ? 2 : 0),
        explicacion: ([con, sin]) =>
          `Con puertas llegan bien ${cuantasBien(con.estado)} de 8, y sin ellas, ${cuantasBien(sin.estado)}. El ruido de un tramo cabe en el margen de ${voltios(margenDe(2))}, y el de ${TRAMOS} tramos sumados casi nunca. Con mil ruidos distintos, el cable sin puertas estropeó el mensaje ${ERRORES_EN_MIL} veces, y el otro, ninguna.`,
      },
    },
    {
      id: 'dos-o-diez-niveles',
      titulo: 'Dos niveles o diez',
      invitacion:
        'La misma alimentación, el mismo ruido y las mismas puertas. En el segundo cable cada cifra puede valer de 0 a 9, así que lleva mucha más información. Mira cuánta llega.',
      configuracion: { ...CABLE_LARGO, tramos: 6 },
      comparar: {
        rotulos: ['Dos niveles', 'Diez niveles'],
        configuracion: { ...CABLE_LARGO, tramos: 6, niveles: 10, mensaje: [1, 9, 3, 8, 1, 9, 4, 8] },
      },
      horizonte: 6,
      fotogramas: [0, 1, 6],
    },
    {
      id: 'fuera-del-margen',
      titulo: 'Un ruido que no cabe en el margen',
      invitacion:
        'Hay puertas en todos los tramos, pero ahora cada uno mueve la tensión hasta 1,2 V. Baja el ruido poco a poco y busca desde qué valor deja de haber errores.',
      configuracion: { ...CABLE_LARGO, tramos: 12, ruido: 1200 },
      horizonte: 12,
      fotogramas: [0, 6, 12],
    },
  ],
};

export default registrar(mesaDeNiveles);
