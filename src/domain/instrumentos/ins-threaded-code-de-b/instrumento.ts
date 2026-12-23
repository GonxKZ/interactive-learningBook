import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const INSTRUCCIONES = ['5 y 0', '5 y 3', '5 los dos', 'Ninguno en los dos'] as const;
const ARBOL = ['9 los dos', '9 y 18', '9 y 27', '27 y 9'] as const;

export const mesaDelHilo: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-threaded-code-de-b',
    titulo: 'Un programa hecho de direcciones',
    resumen:
      'Ejecuta una asignación de B como la ejecutaba su primer compilador, con una lista de direcciones de trozos de código, y la compara con recorrer un árbol y con instrucciones de la máquina.',
    representa: [
      'Que cada trozo acaba saltando a la dirección que hay detrás en la lista, y que las cuentas van en una pila.',
      'Que la lista es el árbol de la expresión recorrido una vez, al compilar.',
      'Los saltos que cuesta cada manera.',
    ],
    omite: [
      'Los nombres de los trozos son nuestros. En el compilador de B eran `va`, `x`, `c`, `b12` y `b1`.',
      'En el árbol se cuentan tres saltos por nodo, la llamada, la elección según la clase y la vuelta. Hay maneras de hacerlo con menos.',
      'Un salto no cuesta lo mismo en todas las máquinas, así que con estos números no se sabe cuánto tarda cada una.',
    ],
    fuentes: [
      { recurso: '05-1972-thompson-users-reference-to-b', lugar: '§12.0' },
      { recurso: '05-1993-ritchie-hopl2-development-of-c-language-pdf', lugar: 'p. 5' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'lista-e-instrucciones',
      titulo: 'La lista y las instrucciones',
      invitacion:
        'A la izquierda, lo que generaba el compilador de B. A la derecha, lo que habría escrito una persona en ensamblador. Cuenta los saltos.',
      configuracion: { programa: 'una-suma', manera: 'lista', x: 7, y: 4 },
      comparar: {
        rotulos: ['Con una lista', 'Con instrucciones'],
        configuracion: { programa: 'una-suma', manera: 'instrucciones', x: 7, y: 4 },
      },
      horizonte: 6,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántos saltos da cada una?',
        opciones: INSTRUCCIONES,
        correcta: ([lista, maquina]) => {
          const [uno, otro] = [lista.estado.saltos, maquina.estado.saltos];
          return uno === otro ? (uno === 0 ? 3 : 2) : otro === 0 ? 0 : 1;
        },
        explicacion: ([lista, maquina]) =>
          `La lista, ${lista.estado.saltos}, uno por orden. Las instrucciones, ${maquina.estado.saltos}. El procesador pasa solo de una a la siguiente, y en la lista hay que ir a buscar cada vez dónde está el trozo que toca.`,
      },
      fotogramas: [0, 2, 4, 5],
    },
    {
      id: 'lista-y-arbol',
      titulo: 'La lista y el árbol',
      invitacion:
        'La misma expresión, aplanada antes de ejecutar y sin aplanar. Fíjate en que las órdenes de la lista salen en el mismo orden en que se acaban los nodos.',
      configuracion: { programa: 'una-cuenta', manera: 'lista', x: 7, y: 4 },
      comparar: {
        rotulos: ['Con una lista', 'Con un árbol'],
        configuracion: { programa: 'una-cuenta', manera: 'arbol', x: 7, y: 4 },
      },
      horizonte: 20,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántos saltos da cada una?',
        opciones: ARBOL,
        correcta: ([lista, arbol]) => {
          const [uno, otro] = [lista.estado.saltos, arbol.estado.saltos];
          return uno === otro ? 0 : uno > otro ? 3 : otro === 2 * uno ? 1 : 2;
        },
        explicacion: ([lista, arbol]) =>
          `${lista.estado.saltos} y ${arbol.estado.saltos}. Hay un nodo por cada orden de la lista. En el árbol, por cada uno se llama, se mira de qué clase es y se vuelve. La lista ya tiene hecho ese paseo.`,
      },
      fotogramas: [0, 3, 9, 18],
    },
  ],
};

export default registrar(mesaDelHilo);
