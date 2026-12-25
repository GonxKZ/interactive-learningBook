import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { letrasDe, motor, resultadoDe, tipoDe } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const milner = (lugar: string) => ({ recurso: '05-1978-milner-theory-of-type-polymorphism', lugar });
const LA_CAJA = 'let r = ref (fn x => x) in (r := (fn n => n + 1), (!r) true)';

const CUANTAS = ['Ninguna', 'Una', 'Dos', 'Tres'] as const;
const QUIEN = ['En ninguno', 'Solo en el que tiene `let`', 'Solo en el del parámetro', 'En los dos'] as const;

export const mesaDelAlgoritmo: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-algoritmo-w',
    titulo: 'Averiguar un tipo',
    resumen:
      'El algoritmo de Milner recorre un programa que no dice ningún tipo, apunta lo que exige cada llamada y va resolviendo las letras. Al final el programa se ejecuta, tenga tipo o no, para ver si había motivo.',
    representa: [
      'Que solo dan información las llamadas, y cada una deja una igualdad entre dos tipos.',
      'Que lo que se nombra con `let` puede tener un tipo distinto en cada uso, y un parámetro no.',
      'Que un programa con tipo no sale mal al ejecutarlo, y que entre los rechazados los hay que irían bien.',
    ],
    omite: [
      'Es la versión que guarda en un solo sitio lo que se sabe de cada letra, que Milner llama J. W hace lo mismo pasándolo de una parte a otra.',
      'El lenguaje no tiene listas, ni textos, ni funciones que se llamen a sí mismas.',
      'Un compilador da el error donde chocan las igualdades, como aquí. Saber cuál de las dos sobra es otro problema.',
    ],
    fuentes: [
      milner('§4.1, p. 366, y §4.3, pp. 369 a 371'),
      {
        recurso: '05-2020-macqueen-harper-reppy-hopl4-history-of-standard-ml',
        lugar: '§4.4, pp. 30 a 32',
      },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'la-composicion',
      titulo: 'Componer dos funciones',
      invitacion:
        'Son las dos igualdades que has hecho a mano. Hay tres parámetros y dos llamadas, así que saldrán cinco letras.',
      configuracion: { programa: 'fn f => fn g => fn x => f (g x)', restriccion: true },
      horizonte: 20,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántas de las cinco letras quedan sin resolver al final?',
        opciones: CUANTAS,
        correcta: ([{ estado }]) => letrasDe(estado) ?? 0,
        explicacion: ([{ estado }]) =>
          `Quedan ${letrasDe(estado) ?? 0}. Las dos igualdades han resuelto una letra cada una, la de \`g\` y la de \`f\`, y las demás pueden ser cualquier cosa. En el tipo se llaman \`'a\`, \`'b\` y \`'c\`.`,
      },
      fotogramas: [0, 3, 4, 5, 6],
    },
    {
      id: 'let-o-parametro',
      titulo: 'La misma función, con nombre o como parámetro',
      invitacion:
        'Los dos programas dan a `id` primero un 1 y después `true`. Al acabar se ejecutan los dos, aunque uno se haya quedado sin tipo.',
      configuracion: { programa: 'let id = fn x => x in (id 1, id true)', restriccion: true },
      comparar: {
        rotulos: ['Con `let`', 'Como parámetro'],
        configuracion: { programa: '(fn id => (id 1, id true)) (fn x => x)', restriccion: true },
      },
      horizonte: 20,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿En cuál de los dos sale `(1, true)` al ejecutarlo?',
        opciones: QUIEN,
        correcta: ([conLet, conParametro]) =>
          (resultadoDe(conLet.estado)?.clase === 'bien' ? 1 : 0) +
          (resultadoDe(conParametro.estado)?.clase === 'bien' ? 2 : 0),
        explicacion: ([conLet, conParametro]) =>
          `El primero tiene tipo, ${tipoDe(conLet.estado) ?? 'ninguno'}. El segundo, ${tipoDe(conParametro.estado) ?? 'ninguno'}. Al ejecutarlos hacen lo mismo. Que un programa se rechace no quiere decir que fuera a salir mal.`,
      },
      fotogramas: [0, 2, 3],
    },
    {
      id: 'una-caja',
      titulo: 'Una caja con y sin la restricción',
      invitacion:
        'El mismo programa con las dos reglas. Fíjate en qué pasa con la letra de la caja cuando se le pone el nombre `r`, y en si al leerla sale la misma.',
      configuracion: { programa: LA_CAJA, restriccion: true },
      comparar: {
        rotulos: ['Con la restricción', 'Sin ella'],
        configuracion: { programa: LA_CAJA, restriccion: false },
      },
      horizonte: 20,
      fotogramas: [0, 3, 5, 9],
    },
    {
      id: 'el-tuyo',
      titulo: 'Escribe el tuyo',
      invitacion:
        'Vale todo lo que ha salido en el capítulo, funciones, `let`, parejas, sumas y cajas. Prueba con uno que falle porque una letra se contenga a sí misma.',
      configuracion: { programa: 'fn f => fn x => f (f x)', restriccion: true },
      horizonte: 60,
      fotogramas: [0, 2, 3, 5],
    },
  ],
};

export default registrar(mesaDelAlgoritmo);
