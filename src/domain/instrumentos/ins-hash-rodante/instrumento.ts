import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { falsos, motor, pesoDe } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const COMPARA = ['En ninguno', 'Solo donde está', 'En los cinco'] as const;
const COINCIDEN = ['En ninguno', 'En uno', 'En siete'] as const;
const DA_IGUAL = ['La primera', 'La última', 'Ninguna, todas cuentan'] as const;

export const mesaDelHash: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-hash-rodante',
    titulo: 'Un resto que se corrige',
    resumen:
      'Una ventana recorre una fila de cifras. De ella solo se guarda el resto de una división, y se corrige con la cifra que sale y la que entra.',
    representa: [
      'Cómo cambia el resto cuando sale una cifra, cuando todo pasa un puesto a la izquierda y cuando entra otra.',
      'En qué sitios coincide con el del patrón, y en cuáles de ellos no está el patrón.',
      'Que según el divisor hay cifras que no cambian el resto.',
    ],
    omite: [
      'Las letras. Un programa toma cada byte como una cifra y usa una base mayor que diez, casi siempre elegida al azar.',
      'El tamaño del divisor. El del capítulo es 2⁶¹ − 1, y con él una coincidencia falsa es rarísima.',
      'El cálculo del primer resto, el único en el que hay que leer la ventana entera.',
    ],
    fuentes: [{ recurso: 'laaksonen-2018-cph', lugar: 'pp. 255-257' }],
  },
  motor,
  escenarios: [
    {
      id: 'una-sale-y-otra-entra',
      titulo: 'Una sale y otra entra',
      invitacion:
        'Se busca 7162 y se divide entre 97. Mira cómo cambia el resto al pasar de 4815 a 8157, y qué ocurre cuando coincide.',
      configuracion: { texto: '481571628', patron: '7162', divisor: 97 },
      horizonte: 40,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿En cuántos de los cinco sitios que mira hay que comparar las cifras una a una?',
        opciones: COMPARA,
        correcta: ([{ estado }]) => (estado.comparaciones === 0 ? 0 : estado.comparaciones === 1 ? 1 : 2),
        explicacion: ([{ estado }]) =>
          `Solo ${estado.comparaciones === 1 ? 'en uno, el último' : `en ${String(estado.comparaciones)}`}. En los otros los restos son distintos, y eso basta para saber que no está. Cuando coinciden sí hay que mirar, porque el mismo resto lo dejan muchos números.`,
      },
      fotogramas: [0, 2, 4],
    },
    {
      id: 'entre-nueve',
      titulo: 'Entre nueve, el orden da igual',
      invitacion: 'Se busca 1234, que solo está al final. Ahora el divisor es 9. Fíjate en la rueda.',
      configuracion: { texto: '124312431234', patron: '1234', divisor: 9 },
      horizonte: 60,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿En cuántos de los ocho primeros sitios coincide el resto?',
        opciones: COINCIDEN,
        correcta: ([{ estado }]) => (falsos(estado) === 0 ? 0 : falsos(estado) === 1 ? 1 : 2),
        explicacion: ([{ estado }]) =>
          `En ${falsos(estado) === 7 ? 'siete' : String(falsos(estado))}. Al dividir entre 9, 10 y 1 dejan el mismo resto, así que todas las cifras valen lo mismo estén donde estén. 1234 y 4312 no se distinguen.`,
      },
      fotogramas: [0, 2, 6],
    },
    {
      id: 'entre-ocho',
      titulo: 'Entre ocho, sobra una cifra',
      invitacion: 'El patrón vuelve a ser 1234 y el divisor es 8. En el texto están también 7234 y 5234.',
      configuracion: { texto: '723452341234', patron: '1234', divisor: 8 },
      horizonte: 60,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Qué cifra de la ventana se puede cambiar sin que cambie el resto?',
        opciones: DA_IGUAL,
        correcta: ([{ estado }]) => (pesoDe(estado.configuracion) === 0 ? 0 : 2),
        explicacion: ([{ estado }]) =>
          `La primera, que vale ${String(pesoDe(estado.configuracion))}. Mil es 8 × 125, y no deja nada. Por eso coinciden ${String(falsos(estado))} sitios en los que no está. Con 2⁶⁴ y una base par les pasa a todas las letras que tienen otras 64 detrás.`,
      },
      fotogramas: [0, 2, 6],
    },
    {
      id: 'libre',
      titulo: 'Con tus cifras y tu divisor',
      invitacion: 'Cambia el divisor y mira en cuántos sitios coincide el resto sin que esté el patrón.',
      configuracion: { texto: '314159265358', patron: '6535', divisor: 11 },
      horizonte: 60,
      fotogramas: [0, 2, 6],
    },
  ],
};

export default registrar(mesaDelHash);
