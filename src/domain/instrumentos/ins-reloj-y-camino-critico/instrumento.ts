import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const resultado = ({ estado }: Final<Estado>): number | string => estado.guardados.at(-1) ?? 'nada claro';
const bueno = ({ estado }: Final<Estado>): number =>
  estado.lista.reduce((suma, dato) => suma + dato, 0) % 2 ** estado.cifras;
const haAcertado = (final: Final<Estado>): boolean => resultado(final) === bueno(final);

const segundo = ({ estado }: Final<Estado>): number | string => estado.guardados[1] ?? 'nada claro';

const CINCO = [5, 3, 1, 4, 2];

export const mesaDelReloj: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-reloj-y-camino-critico',
    titulo: 'Hasta dónde se puede apurar el reloj',
    resumen: 'Un registro y un sumador hechos de NAND suman una lista al ritmo de un reloj que tú eliges.',
    representa: [
      'Cada NAND del registro y del sumador, y el paso que tarda en contestar.',
      'Que el registro copia en el flanco lo que haya, esté terminado o no.',
      'Que lo que hay que esperar depende de cuántas cifras tenga que recorrer el acarreo.',
    ],
    omite: [
      'Que la señal también tarda en recorrer los cables, y que en un chip grande eso pesa tanto como las puertas.',
      'Los sumadores que anticipan el acarreo, que son los que se usan de verdad para no esperar tanto.',
      'La temperatura, la tensión y las diferencias entre chips, por las que un fabricante deja margen.',
    ],
    fuentes: [
      { recurso: 'valvano-2014-ebook-c04-digital-logic', lugar: '§4.3' },
      { recurso: 'von-neumann-1945-edvac', lugar: '§6.3' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'cinco-numeros',
      titulo: 'Cinco sumas con prisa',
      invitacion:
        'El registro empieza en 0 y la lista es 5, 3, 1, 4 y 2. Mira qué hay en la salida del sumador cuando sube el reloj.',
      configuracion: { cifras: 4, periodo: 8, lista: CINCO },
      comparar: {
        rotulos: ['Un flanco cada 8 pasos', 'Un flanco cada 16 pasos'],
        configuracion: { cifras: 4, periodo: 16, lista: CINCO },
      },
      horizonte: 120,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Qué queda en el registro si el reloj sube cada 8 pasos?',
        opciones: ['15', '0', '7', '13'],
        correcta: ([rapido]) => ['15', '0', '7', '13'].indexOf(String(resultado(rapido))),
        explicacion: ([rapido, lento]) =>
          `Quedan ${resultado(rapido)}, y con 16 pasos quedan ${resultado(lento)}. Al sumar 3 a 5 el acarreo tiene que recorrer tres cifras y no le da tiempo; el registro guarda un ${segundo(rapido)} y las sumas siguientes parten ya de un número equivocado.`,
      },
      fotogramas: [0, 8, 16, 24],
    },
    {
      id: 'ocho-cifras',
      titulo: 'El mismo reloj con ocho cifras',
      invitacion:
        'Con cuatro cifras bastaban 15 pasos en el peor caso. Aquí hay ocho, y el acarreo de 255 + 1 las recorre todas.',
      configuracion: { cifras: 8, periodo: 15, lista: [255, 1] },
      comparar: {
        rotulos: ['Un flanco cada 15 pasos', 'Un flanco cada 23 pasos'],
        configuracion: { cifras: 8, periodo: 23, lista: [255, 1] },
      },
      horizonte: 120,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Qué guarda un registro de ocho cifras al sumar 255 y 1 con un flanco cada 15 pasos?',
        opciones: ['0', '224', '256', '255'],
        correcta: ([rapido]) => ['0', '224', '256', '255'].indexOf(String(resultado(rapido))),
        explicacion: ([rapido, lento]) =>
          `Guarda ${resultado(rapido)}, que en binario es ${Number(resultado(rapido)).toString(2)}: el acarreo ha puesto a 0 las cifras a las que ha llegado, y las demás siguen a 1. Con 23 pasos guarda ${resultado(lento)}.`,
      },
      fotogramas: [0, 15, 22, 30],
    },
    {
      id: 'sin-acarreos',
      titulo: 'Una lista en la que nadie se lleva nada',
      invitacion:
        'La lista es 2, 4, 1 y 8, y el reloj va igual de rápido que cuando fallaba la primera escena.',
      configuracion: { cifras: 4, periodo: 8, lista: [2, 4, 1, 8] },
      comparar: {
        rotulos: ['2, 4, 1 y 8', '2, 4, 1 y 9'],
        configuracion: { cifras: 4, periodo: 8, lista: [2, 4, 1, 9] },
      },
      horizonte: 60,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cómo saldrá esta suma con un flanco cada 8 pasos?',
        opciones: ['Mal, porque 8 pasos son pocos para cuatro cifras', 'Bien'],
        correcta: ([final]) => (haAcertado(final) ? 1 : 0),
        explicacion: ([final]) =>
          `Queda ${resultado(final)} y la suma es ${bueno(final)}. Ninguna de estas sumas se lleva nada, así que cada cifra acaba por su cuenta. Lo que tarda un circuito depende de los datos, y el reloj tiene que contar con los peores.`,
      },
      fotogramas: [0, 8, 16],
    },
    {
      id: 'casi-siempre',
      titulo: 'Dos pasos de menos',
      invitacion: 'El peor caso con cuatro cifras son 15 pasos, y aquí hay 13. Compara dos listas parecidas.',
      configuracion: { cifras: 4, periodo: 13, lista: [7, 1, 7] },
      comparar: {
        rotulos: ['7, 1 y 7', '7, 2 y 7'],
        configuracion: { cifras: 4, periodo: 13, lista: [7, 2, 7] },
      },
      horizonte: 80,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Qué lista sale bien con un flanco cada 13 pasos?',
        opciones: ['Las dos', 'Solo la primera', 'Solo la segunda', 'Ninguna'],
        correcta: ([una, otra]) => {
          if (haAcertado(una)) return haAcertado(otra) ? 0 : 1;
          return haAcertado(otra) ? 2 : 3;
        },
        explicacion: ([una, otra]) =>
          `La primera deja ${resultado(una)} y tenía que dejar ${bueno(una)}; la segunda deja ${resultado(otra)} y tenía que dejar ${bueno(otra)}. Un reloj apurado de más acierta casi siempre, y el fallo aparece con unos datos concretos.`,
      },
      fotogramas: [0, 13, 26],
    },
  ],
};

export default registrar(mesaDelReloj);
