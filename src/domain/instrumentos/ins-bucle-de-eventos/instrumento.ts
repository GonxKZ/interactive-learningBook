import type { Mesa } from '../../laboratorios/nucleo/motor.ts';
import { registrar } from '../../laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const LETRAS = `setTimeout(() => {
  console.log('A');
  Promise.resolve()
    .then(() => console.log('B'));
}, 0);
setTimeout(() => console.log('C'), 0);
Promise.resolve()
  .then(() => console.log('D'))
  .then(() => console.log('E'));
console.log('F');`;

const DOS_CADENAS = `Promise.resolve()
  .then(() => console.log('a1'))
  .then(() => console.log('a2'));
Promise.resolve()
  .then(() => console.log('b1'))
  .then(() => console.log('b2'));`;

const DOS_QUE_ESPERAN = `async function cuenta(quien) {
  console.log(quien, '1');
  await null;
  console.log(quien, '2');
  await null;
  console.log(quien, '3');
}
setTimeout(() => console.log('plazo'), 0);
cuenta('Ana');
cuenta('Luis');`;

const SIN_FIN = `function otra() {
  Promise.resolve().then(otra);
}
setTimeout(() => console.log('fin'), 0);
otra();`;

const enFila = ({ escrito }: Estado): string => escrito.join(' ');

export const mesaDelBucle: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-bucle-de-eventos',
    titulo: 'En qué orden pasan las cosas en Node',
    resumen:
      'Un programa con promesas y temporizadores, línea a línea, y las dos colas donde espera lo que apunta.',
    representa: [
      'El orden en que Node ejecuta un programa así. Al construir el libro se prueban programas al azar aquí y en Node, y tienen que escribir lo mismo.',
      'La cola de microtareas, que se vacía entera entre un temporizador y otro.',
      'Que un temporizador de cero milisegundos espera uno, como en Node.',
    ],
    omite: [
      'Lo que tarda cada línea. En un programa de verdad el reloj sigue mientras se ejecuta, y un temporizador puede sonar tarde.',
      'Lo demás que atiende el bucle, como la red o los archivos, y la cola de `process.nextTick`.',
      'Los errores. Aquí no falla ninguna promesa.',
    ],
    fuentes: [
      { recurso: 'ostep-2023-ch33', lugar: '§33.1, pp. 1 y 2' },
      {
        recurso: '16_lib_2016_aosa_500l_web_crawler_asyncio_coroutines',
        lugar: '«Programming With Callbacks»',
      },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'letras',
      titulo: 'Seis letras',
      invitacion:
        'Antes de empezar, escribe en un papel en qué orden saldrán las seis letras. Después puedes cambiar el programa y probar con el tuyo.',
      configuracion: { programa: LETRAS },
      horizonte: 20,
      fotogramas: [0, 4, 8, 15],
      prediccion: {
        pregunta: '¿En qué orden se escriben las letras?',
        opciones: ['A C D E F B', 'F A C D E B', 'F D E A B C', 'F D E A C B'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) =>
          ['A C D E F B', 'F A C D E B', 'F D E A B C', 'F D E A C B'].indexOf(enFila(estado)),
        explicacion: ([{ estado }]) =>
          `Sale ${enFila(estado)}. El programa acaba antes de que empiece nada de lo que ha apuntado, y después van las promesas. La B se adelanta a la C porque la cola de microtareas se vacía entre un temporizador y otro.`,
      },
    },
    {
      id: 'dos-cadenas',
      titulo: 'Dos promesas a la vez',
      invitacion:
        'Cada promesa tiene dos funciones detrás. Mira cuándo entra en la cola la segunda de cada una.',
      configuracion: { programa: DOS_CADENAS },
      horizonte: 12,
      fotogramas: [0, 2, 6, 10],
      prediccion: {
        pregunta: '¿Qué se escribe justo después de «a1»?',
        opciones: ['a2, que va detrás en su cadena', 'b1, que ya estaba en la cola'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => (estado.escrito[1] === 'a2' ? 0 : 1),
        explicacion: ([{ estado }]) =>
          `Sale ${enFila(estado)}. La segunda función de una cadena no entra en la cola hasta que acaba la primera, y para entonces ya había otra delante.`,
      },
    },
    {
      id: 'dos-que-esperan',
      titulo: 'Dos funciones con `await`',
      invitacion:
        'La misma función, llamada dos veces, se para dos veces. Fíjate en dónde se queda lo que le falta por hacer a cada una.',
      configuracion: { programa: DOS_QUE_ESPERAN },
      horizonte: 24,
      fotogramas: [0, 6, 13, 19],
      prediccion: {
        pregunta: '¿Cuándo suena el temporizador, que se puso antes de llamar a nadie?',
        opciones: [
          'Entre Ana y Luis',
          'Después del primer `await` de cada una',
          'Cuando las dos han acabado',
        ],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => {
          const antes = estado.escrito.indexOf('plazo');
          return antes === estado.escrito.length - 1 ? 2 : antes < 2 ? 0 : 1;
        },
        explicacion: ([{ estado }]) =>
          `Es lo último que se escribe, detrás de ${estado.escrito.length - 1} líneas. Lo que hay después de un \`await\` va a la misma cola que las promesas, y mientras quede algo ahí el temporizador no sale.`,
      },
    },
    {
      id: 'sin-fin',
      titulo: 'Una cola que no se vacía',
      invitacion:
        'La función `otra` se vuelve a apuntar cada vez que se ejecuta. Cuando lo hayas visto, cambia su línea por `setTimeout(otra, 0);` y mira si así deja pasar al temporizador.',
      configuracion: { programa: SIN_FIN },
      horizonte: 13,
      fotogramas: [0, 5, 13],
      prediccion: {
        pregunta: '¿Llega a sonar el temporizador?',
        opciones: ['Sí, en cuanto pasa su milisegundo', 'No, porque siempre queda una microtarea'],
        segun: 'esta-historia',
        hastaElHorizonte: true,
        correcta: ([{ estado }]) => (estado.escrito.length > 0 ? 0 : 1),
        explicacion: ([{ estado }]) =>
          `Cada vez que sale \`otra\` deja en la cola otra igual, así que la cola no llega a estar vacía. En estos pasos se ha apuntado ${Math.max(0, ...Object.values(estado.apuntadas))} veces, y el reloj sigue en ${estado.ahora} ms. En Node el programa se quedaría así para siempre, con el procesador ocupado.`,
      },
    },
  ],
};

export default registrar(mesaDelBucle);
