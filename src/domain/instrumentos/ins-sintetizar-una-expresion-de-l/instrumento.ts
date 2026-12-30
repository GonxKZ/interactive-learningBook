import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Expresion } from './expresion.ts';
import { escribir } from './expresion.ts';
import { COMPROBADOS, motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const X: Expresion = { hoja: 'x' };
/** `x * x + x` */
export const CUADRADO_MAS_X: Expresion = {
  operador: '+',
  izquierda: { operador: '*', izquierda: X, derecha: X },
  derecha: X,
};
/** `(x + 1) * (x + 2)` */
export const PRODUCTO: Expresion = {
  operador: '*',
  izquierda: { operador: '+', izquierda: X, derecha: { hoja: 1 } },
  derecha: { operador: '+', izquierda: X, derecha: { hoja: 2 } },
};

const LOTE = 200;
const nombrada = ({ encontrada }: Estado): string => (encontrada === null ? 'ninguna' : escribir(encontrada));
const acierta = ({ revision }: Estado): boolean => revision?.distinto === null;

export const mesaDeSintesis: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-sintetizar-una-expresion-de-l',
    titulo: 'Un programa que escribe programas',
    resumen:
      'Alguien tiene una expresión en la cabeza y solo da unos ejemplos, qué número entra y qué número tiene que salir. El buscador prueba todas las expresiones de L, de la más corta a la más larga, hasta que una acierta los ejemplos. Después se compara con la que se quería en dos mil números. Añade tú los ejemplos que le falten.',
    representa: [
      'Que se puede escribir un programa buscándolo entre todos los posibles.',
      'Que los ejemplos son todo lo que se le ha pedido. Lo que no digan lo pone él.',
      'Que un ejemplo en el que ha fallado enseña más que otros muchos en los que acierta.',
    ],
    omite: [
      'Los resolutores, que en vez de probar una a una plantean ecuaciones.',
      'Las expresiones con más de cuatro números, que son cientos de miles.',
    ],
    fuentes: [
      {
        recurso: '06-2020-cornell-cs6120-lesson-12-garbage-collection',
        lugar: '«Lesson 12: Program Synthesis»',
      },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'dos-ejemplos',
      titulo: 'Dos ejemplos',
      invitacion:
        'Lo que se quiere es `x * x + x`. Al buscador solo se le dice que con 0 sale 0 y con 1 sale 2. Son los dos puntos del dibujo, y cada expresión es una curva.',
      configuracion: { objetivo: CUADRADO_MAS_X, ejemplos: [0, 1], aprende: false, lote: LOTE },
      horizonte: 2,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Qué expresión encontrará?',
        opciones: ['La que se quería', 'Otra más corta', 'Ninguna, porque dos ejemplos son pocos'],
        correcta: ([{ estado }]) => (estado.encontrada === null ? 2 : acierta(estado) ? 0 : 1),
        explicacion: ([{ estado }]) =>
          `Encuentra \`${nombrada(estado)}\`, que también da 0 con 0 y 2 con 1. Coincide con la que se quería en ${estado.revision?.coinciden ?? 0} números de ${COMPROBADOS}.`,
      },
      fotogramas: [0, 1, 2],
    },
    {
      id: 'dos-parejas',
      titulo: 'Con el 0 y el 1, o con el 1 y el 2',
      invitacion:
        'La misma expresión, `x * x + x`, y otra vez dos ejemplos. Cuando acabe puedes quitarlos y poner otros.',
      configuracion: { objetivo: CUADRADO_MAS_X, ejemplos: [0, 1], aprende: false, lote: LOTE },
      comparar: {
        rotulos: ['Con 0 y 1', 'Con 1 y 2'],
        configuracion: { objetivo: CUADRADO_MAS_X, ejemplos: [1, 2], aprende: false, lote: LOTE },
      },
      horizonte: 2,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Con qué pareja saldrá la que se quería?',
        opciones: ['Con las dos', 'Solo con el 1 y el 2', 'Con ninguna'],
        correcta: ([{ estado: una }, { estado: otra }]) => (!acierta(otra) ? 2 : acierta(una) ? 0 : 1),
        explicacion: ([{ estado: una }, { estado: otra }]) =>
          `Con 0 y 1 sale \`${nombrada(una)}\`, y con 1 y 2, \`${nombrada(otra)}\`. El número de ejemplos es el mismo. El 2 da 6, y eso ya no lo consigue ninguna de las cortas.`,
      },
      fotogramas: [0, 1, 2],
    },
    {
      id: 'aprende-de-sus-fallos',
      titulo: 'Aprender de los fallos',
      invitacion:
        'Ahora se quiere `(x + 1) * (x + 2)`, y se empieza con un ejemplo. Cada vez que el buscador encuentra una que no es, se le enseña un número en el que falla.',
      configuracion: { objetivo: PRODUCTO, ejemplos: [0], aprende: true, lote: LOTE },
      horizonte: 40,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántos ejemplos tendrá cuando dé con la buena?',
        opciones: ['Tres o cuatro', 'Unos veinte', 'Más de cien'],
        correcta: ([{ estado }]) => (estado.ejemplos.length < 5 ? 0 : estado.ejemplos.length <= 100 ? 1 : 2),
        explicacion: ([{ estado }]) =>
          `Acaba con ${estado.ejemplos.length} y ha probado ${estado.probadas} expresiones. Cada ejemplo está escogido porque descarta justo la que parecía buena.`,
      },
      fotogramas: [0, 2, 4, 20, 31],
    },
  ],
};

export default registrar(mesaDeSintesis);
