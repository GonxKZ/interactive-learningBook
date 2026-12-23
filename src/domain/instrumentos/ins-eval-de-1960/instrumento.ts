import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Definicion } from './evaluador.ts';
import { comoExpresion } from './evaluador.ts';
import { escribir } from './expresion.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

/** El átomo de más a la izquierda, con el nombre que le puso McCarthy. */
export const FF: Definicion = {
  nombre: 'FF',
  funcion: '(LAMBDA (X) (COND ((ATOM X) X) (T (FF (CAR X)))))',
};
/** Llama a la función que le dan. Su segundo parámetro no lo usa nadie, y se llama X. */
export const LLAMA: Definicion = { nombre: 'LLAMA', funcion: '(LAMBDA (F X) (F))' };
export const DOS_EQUIS =
  "((LAMBDA (X) (LLAMA (FUNCTION (LAMBDA () X)) 'DE-QUIEN-LLAMA)) 'DE-DONDE-SE-ESCRIBE)";

/** Lo que ha dado el programa, o `null` si se ha parado antes. */
export function resultado({ historia }: Estado): string | null {
  const final = historia.apuntes.at(-1);
  if (final === undefined || final.hecho.tipo === 'falla' || final.ultimo === null) return null;
  return escribir(comoExpresion(final.ultimo));
}

const RESULTADOS = [
  'Las dos dan `DE-QUIEN-LLAMA`',
  'Las dos dan `DE-DONDE-SE-ESCRIBE`',
  'La de la izquierda da `DE-QUIEN-LLAMA`, y la otra `DE-DONDE-SE-ESCRIBE`',
  'La de la izquierda da `DE-DONDE-SE-ESCRIBE`, y la otra `DE-QUIEN-LLAMA`',
] as const;

export const mesaDelEval: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-eval-de-1960',
    titulo: 'El evaluador de 1960',
    resumen:
      'Calcula una expresión de Lisp como lo hacía `eval`, con la lista de parejas a la vista, y deja elegir en qué lista busca los nombres una función.',
    representa: [
      'Que todo lo que vale un nombre está en una lista, y que se busca desde el principio.',
      'Que al entrar en una función se añaden parejas a la lista, y al salir vuelve a ser la de antes.',
      'Que el valor de una variable libre depende de qué lista se use.',
    ],
    omite: [
      'Las celdas de memoria en las que están las listas, y cómo se recuperan.',
      'Que el programa de Russell guardaba lo que estaba a medias en una pila de verdad, en código de la 704.',
      'Los números. En el artículo de 1960, el `eval` impreso tampoco los tiene.',
    ],
    fuentes: [
      { recurso: '05-1960-mccarthy-recursive-functions-symbolic-expressions', lugar: '§3f, p. 16 a 18' },
      { recurso: '05-1979-mccarthy-hopl1-history-of-lisp', lugar: 'p. 9 y 11' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'una-llamada',
      titulo: 'Una función con dos parámetros',
      invitacion:
        'Fíjate en la lista. Empieza vacía, y al entrar en la función aparecen dos parejas. De ahí sale lo que valen `X` e `Y`.',
      configuracion: {
        programa: "((LAMBDA (X Y) (CONS (CAR X) Y)) '(A B) '(C D))",
        definiciones: [],
        regla: 'quien-llama',
      },
      horizonte: 20,
      fotogramas: [0, 4, 6, 10],
    },
    {
      id: 'se-llama-a-si-misma',
      titulo: 'Tres equis en la lista',
      invitacion:
        '`FF` da el átomo de más a la izquierda, y se llama a sí misma con la mitad de lo que tenía. Mira cuántas parejas se llaman `X` y cuál se usa.',
      configuracion: { programa: "(FF '((A . B) . C))", definiciones: [FF], regla: 'quien-llama' },
      horizonte: 50,
      fotogramas: [0, 4, 16, 28],
    },
    {
      id: 'dos-equis',
      titulo: 'La misma función, con dos listas',
      invitacion:
        'La función `(LAMBDA () X)` usa una `X` que no es suya, y en el programa hay dos. Mira en qué pareja la encuentra cada historia.',
      configuracion: { programa: DOS_EQUIS, definiciones: [LLAMA], regla: 'quien-llama' },
      comparar: {
        rotulos: ['Con la lista de quien llama', 'Con la lista de donde se escribió'],
        configuracion: { programa: DOS_EQUIS, definiciones: [LLAMA], regla: 'donde-se-escribe' },
      },
      horizonte: 30,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: 'El programa es el mismo a los dos lados. ¿Qué da en cada uno?',
        opciones: RESULTADOS,
        correcta: ([una, otra]) => {
          const [a, b] = [resultado(una.estado), resultado(otra.estado)];
          if (a === b) return a === 'DE-QUIEN-LLAMA' ? 0 : 1;
          return a === 'DE-QUIEN-LLAMA' ? 2 : 3;
        },
        explicacion: ([una, otra]) =>
          `A la izquierda da \`${resultado(una.estado) ?? 'nada'}\`, porque \`LLAMA\` tiene un parámetro que también se llama \`X\` y su pareja es la primera que se encuentra. A la derecha da \`${resultado(otra.estado) ?? 'nada'}\`. La función se guardó con su lista, y en ella todavía no estaba esa pareja.`,
      },
      fotogramas: [0, 7, 10, 13],
    },
  ],
};

export default registrar(mesaDelEval);
