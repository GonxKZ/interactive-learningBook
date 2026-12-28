/** Cuánto espera una suma a su último acarreo, y qué se gana y qué se paga por no esperarlo. */
import { registrar, type Mesa } from '../../laboratorios/nucleo/motor.ts';
import { cascadaHasta, motor, type Accion, type Configuracion, type Estado, type Suceso } from './motor.ts';

const PEOR_CASO: Configuracion = {
  diseno: 'cascada',
  antes: '0111111111111111',
  a: '0111111111111111',
  b: '0000000000000001',
};

const TREINTA_Y_DOS: Configuracion = {
  diseno: 'cascada',
  antes: '01111111111111111111111111111111',
  a: '01111111111111111111111111111111',
  b: '00000000000000000000000000000001',
};

/** Lo que duran tres sumas seguidas: sitio para cambiar una cifra al acabar y volver a esperar, y luego otra. */
const CON_CIFRAS_CAMBIADAS = 3 * 36;

/** En qué tramo de la pregunta cae una espera. */
const tramoDe = ({ puertas }: Estado): number => (puertas < 6 ? 0 : puertas < 20 ? 1 : 2);

export const mesaDelAcarreo: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-carrera-del-acarreo',
    titulo: 'La carrera del acarreo',
    resumen:
      'Los dos números acaban de llegar y el resultado no es bueno hasta que el último acarreo ha pasado. Cada paso es el tiempo de una puerta.',
    representa: [
      'Se simulan todas las puertas del sumador, y cada paso es el tiempo que tarda una.',
      'Al principio, en la salida está todavía la suma anterior.',
      'Los tres sumadores dan siempre el mismo resultado y se diferencian en cuántas puertas seguidas atraviesa el acarreo.',
    ],
    omite: [
      'Todas las puertas tardan lo mismo. En un chip, la que mueve muchas entradas tarda más, y en el árbol de treinta y dos cifras hay una que mueve dieciocho.',
      'Los cables no tardan nada. En el árbol cruzan medio número de lado a lado, y en un chip eso cuenta.',
      'El circuito no sabe cuándo ha acabado. Quien lo usa tiene que esperar lo que tarde el peor caso.',
    ],
    fuentes: [
      { recurso: 'valvano-2014-ebook-c04-digital-logic', lugar: '§4.4, sumador de ocho bits en cascada' },
      { recurso: 'dpv-2006-ch01', lugar: 'ejercicio 1.30, p. 50, acarreo anticipado' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'peor-caso',
      titulo: 'Un 1 que empuja a todos los demás',
      invitacion:
        'Cada columna es una ficha de dominó con una cifra de cada número, y la de la derecha, que tiene dos unos, se cae sola. Mira puerta a puerta lo que se lee debajo, porque casi todos los números que salen por el camino son falsos.',
      configuracion: PEOR_CASO,
      horizonte: CON_CIFRAS_CAMBIADAS,
      fotogramas: [0, 11, 32],
      prediccion: {
        pregunta: '¿Cuántas puertas pasan hasta que la suma de dieciséis cifras está acabada?',
        opciones: ['Menos de 6', 'Entre 6 y 19', '20 o más'],
        segun: 'esta-historia',
        correcta: ([final]) => tramoDe(final.estado),
        explicacion: ([final]) =>
          `Pasan ${final.estado.puertas}. El acarreo recorre ${cascadaHasta(final.estado.a, final.estado.b)} cifras y en cada una atraviesa dos puertas, porque ninguna puede contestar antes que la de su derecha.`,
      },
    },
    {
      id: 'segun-los-numeros',
      titulo: 'La misma máquina con otros números',
      invitacion:
        'Las dos sumas tienen dieciséis cifras, y en la segunda no hay ni un acarreo. Toca una cifra de cualquier ficha para cambiarla y mira hasta dónde llega el empujón.',
      configuracion: PEOR_CASO,
      comparar: {
        rotulos: ['Con un acarreo largo', 'Sin acarreos'],
        configuracion: {
          diseno: 'cascada',
          antes: PEOR_CASO.antes,
          a: '0101010101010101',
          b: '1010101010101010',
        },
      },
      horizonte: CON_CIFRAS_CAMBIADAS,
      fotogramas: [0, 4, 32],
    },
    {
      id: 'no-esperar',
      titulo: 'En cascada o en árbol',
      invitacion:
        'La misma suma de treinta y dos cifras en dos sumadores distintos. En el segundo hay fichas atadas, que caen a la vez. Compara cuánto espera cada uno y cuántas puertas tiene.',
      configuracion: TREINTA_Y_DOS,
      comparar: {
        rotulos: ['En cascada', 'En árbol'],
        configuracion: { ...TREINTA_Y_DOS, diseno: 'arbol' },
      },
      horizonte: 64,
      fotogramas: [0, 15, 64],
    },
    {
      id: 'por-bloques',
      titulo: 'Saltar de cuatro en cuatro',
      invitacion:
        'Las fichas van atadas de cuatro en cuatro, y el acarreo salta el bloque entero. Fíjate en qué cifras se arreglan antes.',
      configuracion: { ...TREINTA_Y_DOS, diseno: 'bloques' },
      horizonte: 25,
      fotogramas: [0, 10, 25],
    },
  ],
};

export default registrar(mesaDelAcarreo);
