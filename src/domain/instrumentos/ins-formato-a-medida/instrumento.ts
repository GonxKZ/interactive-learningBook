import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '../../laboratorios/nucleo/motor.ts';
import { falloDe, decimal } from './lectura.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

/** Uno de signo, cuatro de exponente y tres de fracción. */
const OCHO_BITS = { exponente: 4, fraccion: 3, subnormales: true, modo: 'al-par' } as const;
const DIECISEIS_BITS = { ...OCHO_BITS, exponente: 5, fraccion: 10 } as const;

const PASOS = 5;

const guardadoEn = ({ estado }: Final<Estado>): string => motor.examinar(estado, 'resultado')?.valor ?? '';
const errorDe = ({ estado }: Final<Estado>): string => {
  const fallo = falloDe(estado);
  return fallo === null ? 'más de lo que se puede escribir' : decimal(fallo.error);
};

export const mesaDelFormato: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-formato-a-medida',
    titulo: 'Un formato a medida',
    resumen:
      'Reparte los bits entre el exponente y la fracción y mira qué números existen y cuál se guarda en lugar del que escribes.',
    representa: [
      'Los formatos binarios de IEEE 754 con cualquier reparto de hasta 32 bits, con su sesgo, su bit oculto, sus subnormales y sus infinitos.',
      'El redondeo de un valor exacto en los cuatro modos, también al pasar del mayor número. Con los tamaños de binary16 y binary32 se ha comparado con lo que hace JavaScript.',
    ],
    omite: [
      'Las operaciones. Aquí se guarda un número cada vez, y para sumar está la mesa de coma flotante del laboratorio de representación.',
      'Los formatos que se apartan de la norma, como el de ocho bits E4M3, que usa para números los bits del infinito.',
      'El ajuste FTZ de los procesadores, que convierte en 0 todo lo que no llega al menor número normal. Sin subnormales, aquí se guarda el más cercano, que puede ser ese menor número.',
      'Cómo lo hace el circuito. Un procesador no tiene el valor exacto delante y le bastan unos pocos bits de más.',
    ],
    fuentes: [
      { recurso: 'kahan-1997-ieee754-status', lugar: 'p. 2 a 4' },
      { recurso: 'goldberg-1991-floating-point', lugar: 'p. 191 a 209' },
      { recurso: 'cmu-15213-2015-04-float', lugar: 'p. 17 y 18' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'seis-y-medio',
      titulo: 'Guardar un 6,5',
      invitacion:
        'Avanza paso a paso y mira la ventana, el punto y los vecinos. Después cambia cuántos bits tiene cada campo.',
      configuracion: { ...OCHO_BITS, valor: '6,5' },
      horizonte: PASOS,
      fotogramas: [0, 2, 5],
    },
    {
      id: 'un-bit-menos',
      titulo: 'El mismo número con un bit menos',
      invitacion: 'A la derecha, la fracción tiene dos bits en lugar de tres. Fíjate en los vecinos.',
      configuracion: { ...OCHO_BITS, valor: '6,5' },
      comparar: {
        rotulos: ['Tres bits de fracción', 'Dos bits de fracción'],
        configuracion: { ...OCHO_BITS, fraccion: 2, valor: '6,5' },
      },
      horizonte: PASOS,
      fotogramas: [0, 3, 5],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Qué guarda el formato con un bit menos cuando le pides un 6,5?',
        opciones: ['Un 6', 'Un 7', 'Un 6,5'],
        correcta: ([, corto]) => ['6', '7', '6,5'].indexOf(guardadoEn(corto)),
        explicacion: ([largo, corto]) =>
          `Con tres bits guarda ${guardadoEn(largo)}. Con dos, el 6 y el 7 están a la misma distancia, y en un empate gana el que tiene un 0 en el último bit. Guarda ${guardadoEn(corto)}.`,
      },
    },
    {
      id: 'un-decimo',
      titulo: 'Un décimo, con ocho bits y con dieciséis',
      invitacion: 'Compara lo cerca que se queda cada formato.',
      configuracion: { ...OCHO_BITS, valor: '0,1' },
      comparar: {
        rotulos: ['Ocho bits', 'Dieciséis bits'],
        configuracion: { ...DIECISEIS_BITS, valor: '0,1' },
      },
      horizonte: PASOS,
      fotogramas: [0, 3, 5],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿En cuál de los dos formatos hay un 0,1 exacto?',
        opciones: ['En ninguno', 'Solo en el de dieciséis bits', 'En los dos'],
        correcta: (finales) => finales.filter((final) => guardadoEn(final) === '0,1').length,
        explicacion: ([ocho, dieciseis]) =>
          `Con ocho bits se equivoca en ${errorDe(ocho)} y con dieciséis, en ${errorDe(dieciseis)}. Con más bits se acerca más, pero las cifras binarias de 0,1 no terminan y no cabe en ningún formato.`,
      },
    },
    {
      id: 'cerca-del-cero',
      titulo: 'El hueco que rodea al cero',
      invitacion:
        'El número es más pequeño que el menor de los normales. Mira qué vecinos tiene en cada caso.',
      configuracion: { ...OCHO_BITS, valor: '0,003' },
      comparar: {
        rotulos: ['Con subnormales', 'Sin subnormales'],
        configuracion: { ...OCHO_BITS, subnormales: false, valor: '0,003' },
      },
      horizonte: PASOS,
      fotogramas: [0, 3, 5],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Qué se guarda en lugar de 0,003 cuando no hay subnormales?',
        opciones: ['Un 0', 'El menor número normal, 0,015625', 'Un 0,00390625'],
        correcta: ([, sin]) => ['0', '0,015625', '0,00390625'].indexOf(guardadoEn(sin)),
        explicacion: ([con, sin]) =>
          `Entre el 0 y 0,015625 no queda ningún número, y 0,003 está más cerca del ${guardadoEn(sin)}. Con subnormales se guarda ${guardadoEn(con)}.`,
      },
    },
    {
      id: 'pasarse-del-mayor',
      titulo: 'Pasarse del mayor número',
      invitacion: 'El mayor número de este formato es el 240. Los dos que vas a guardar son más grandes.',
      configuracion: { ...OCHO_BITS, valor: '247' },
      comparar: { rotulos: ['247', '250'], configuracion: { ...OCHO_BITS, valor: '250' } },
      horizonte: PASOS,
      fotogramas: [0, 3, 5],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Qué se guarda al pedir 247 y al pedir 250?',
        opciones: ['Un 240 las dos veces', 'Un infinito las dos veces', 'Un 240 y un infinito'],
        correcta: ([uno, otro]) =>
          guardadoEn(uno) !== guardadoEn(otro) ? 2 : guardadoEn(uno) === '240' ? 0 : 1,
        explicacion: ([uno, otro]) =>
          `Se guardan ${guardadoEn(uno)} y ${guardadoEn(otro)}. Detrás del 240 vendría el 256, que ya no cabe, y el límite está a mitad de camino, en 248.`,
      },
    },
    {
      id: 'contar-hasta-mil',
      titulo: 'Contar hasta mil con pocos bits',
      invitacion:
        'Quita bits de uno en uno y prueba con 999 y con 1000. Ninguno de los dos puede cambiar al guardarlo.',
      configuracion: { ...DIECISEIS_BITS, valor: '999' },
      horizonte: PASOS,
      fotogramas: [0, 5],
    },
    {
      id: 'libre',
      titulo: 'A tu aire',
      invitacion: 'Escribe cualquier número, cambia el formato y el modo, y toca los bits del resultado.',
      configuracion: { exponente: 8, fraccion: 23, subnormales: true, modo: 'al-par', valor: '0,1' },
      horizonte: PASOS,
      fotogramas: [0, 3, 5],
    },
  ],
};

export default registrar(mesaDelFormato);
