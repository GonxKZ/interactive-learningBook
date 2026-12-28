import type { Mesa } from '../../laboratorios/nucleo/motor.ts';
import { registrar } from '../../laboratorios/nucleo/motor.ts';
import { AUXILIARES } from './corutina.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

export const mesaDeLasCorutinas: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-corutina-con-y-sin-pila',
    titulo: 'Parar con una pila y sin ella',
    resumen:
      'El mismo productor y el mismo consumidor en dos máquinas. Una guarda la pila entera al parar, y la otra, lo de cada función por separado.',
    representa: [
      'Qué hay en cada pila y en el montón cada vez que el control pasa de uno a otro.',
      'Que sin pila tienen que saber parar todas las funciones que hay entre el productor y la que cede, como con `yield from` en Python.',
      'Que para sacar un valor basta un cambio de pila en una, y en la otra vuelven todas.',
    ],
    omite: [
      'Cuánto ocupa cada cosa. Una pila propia gasta una página de 4096 bytes aunque tenga un solo marco, y un marco suelto puede ser de 16.',
      'Que no todos los lenguajes avisan. Aquí la máquina sin pila se detiene con un error, y Python crea un generador que nadie usa y sigue como si nada.',
      'Que el compilador puede guardar el objeto de una función dentro del de la que la llama, y no pedir memoria.',
    ],
    fuentes: [
      { recurso: '09-2004-moura-ierusalimschy-revisiting-coroutines-mcc15-04', lugar: '§2.3, p. 5' },
      { recurso: '09-2009-pep-0380-yield-from', lugar: '«Motivation»' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'cede-el-productor',
      titulo: 'Un productor y un consumidor',
      invitacion:
        'El `ceder` está en el propio productor, y las dos máquinas funcionan. Muévelo a una función auxiliar, y después a otra que llame a esa.',
      configuracion: { auxiliares: 0, corutinas: [] },
      horizonte: 9,
      fotogramas: [0, 2, 3, 8],
    },
    {
      id: 'cede-una-auxiliar',
      titulo: 'Parar desde otra función',
      invitacion:
        'Ahora el productor llama a `entrega`, y es ella la que cede. Cuando veas lo que pasa, conviértela en corutina y vuelve a probar.',
      configuracion: { auxiliares: 1, corutinas: [] },
      horizonte: 10,
      fotogramas: [0, 3, 4, 9],
      prediccion: {
        pregunta: '¿Qué ocurre en la máquina sin pila cuando cede `entrega`?',
        opciones: [
          'Lo mismo que en la otra',
          'Se guarda el productor y se pierde `entrega`',
          'No puede parar, y se queda en ese punto',
        ],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => (estado.sin.fallo !== null ? 2 : estado.sin.recibido.length > 0 ? 0 : 1),
        explicacion: ([{ estado }]) =>
          `Se detiene en \`${estado.sin.fallo?.en ?? 'entrega'}\`. Su marco está en la pila del consumidor, y para devolvérsela habría que quitarlo de ahí. No hay otro sitio donde guardarlo, porque \`entrega\` no es una corutina.`,
      },
    },
    {
      id: 'cinco-auxiliares',
      titulo: 'Cinco funciones de por medio',
      invitacion:
        'Hay cinco funciones entre el productor y el `ceder`, y se han convertido todas. Compara lo que guarda cada máquina, y lo que tiene que hacer para sacar un valor.',
      configuracion: { auxiliares: AUXILIARES.length, corutinas: AUXILIARES },
      horizonte: 10,
      fotogramas: [0, 3, 4, 9],
      prediccion: {
        pregunta: '¿Cuántas funciones tienen que volver, en la máquina sin pila, para que salga un valor?',
        opciones: ['Una, la que cede', 'Seis, todas', 'Ninguna, se cambia de pila'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => (estado.sin.vueltas > 1 ? 1 : estado.sin.vueltas === 1 ? 0 : 2),
        explicacion: ([{ estado }]) =>
          `Vuelven ${estado.sin.vueltas}, y al seguir hay que entrar otra vez en todas. Con pila se hace un cambio, haya las llamadas que haya. Lo guardado es lo mismo en las dos, ${estado.sin.vueltas} marcos.`,
      },
    },
  ],
};

export default registrar(mesaDeLasCorutinas);
