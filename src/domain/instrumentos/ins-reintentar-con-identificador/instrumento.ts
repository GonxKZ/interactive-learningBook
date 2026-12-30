/** Una compra que se pide varias veces, y una tienda que puede saber, o no, que es la misma. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { alternativas, aSuNombre, IDENTIFICADOR, iniciar, reducir, siguiente } from './estado.ts';
import type { Accion, Configuracion, Estado, Paquete, Suceso } from './estado.ts';
import { examinar, idDeButaca, idDePaquete, laEntrada, nombreDe, piezas } from './piezas.ts';

const peticion = (intento: number): Paquete => ({ clase: 'peticion', intento });
const respuesta = (intento: number): Paquete => ({ clase: 'respuesta', intento });

function describir(accion: Accion, { pedidas }: Estado): string {
  switch (accion.tipo) {
    case 'pide':
      return pedidas === 0 ? 'Ana pide la entrada' : 'Ana vuelve a pedirla';
    case 'llega':
      return `Llega ${nombreDe(accion.paquete)}`;
    case 'se-pierde':
      return `Se pierde ${nombreDe(accion.paquete)}`;
    case 'devuelve':
      return 'Ana devuelve la entrada';
    case 'olvida':
      return 'La tienda tira el identificador';
  }
}

function contar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'sale':
      return suceso.intento === 1
        ? `Ana pide una entrada${suceso.conIdentificador ? ` y le pone un identificador, ${IDENTIFICADOR}` : ''}.`
        : `No le han contestado y la pide otra vez. La petición ${suceso.intento} es igual que la primera${suceso.conIdentificador ? ', también en el identificador' : ''}.`;
    case 'vende':
      return `Llega la petición ${suceso.intento}. La tienda vende la butaca ${suceso.butaca}${suceso.apunta ? ` y apunta que es la de ${IDENTIFICADOR}` : ''}.`;
    case 'repetida':
      return `Llega la petición ${suceso.intento}. ${IDENTIFICADOR} ya está apuntado, así que no se vende nada. Se contesta con ${laEntrada(suceso.entrada)}.`;
    case 'contestan': {
      const { intento, entrada, yaLoSabia, deMas } = suceso;
      if (deMas)
        return `A Ana le llega la respuesta a la ${intento}, con ${laEntrada(entrada)}. Es otra, y ella solo quería una.`;
      return `A Ana le llega la respuesta a la ${intento}, con ${laEntrada(entrada)}.${yaLoSabia ? ' De esa butaca ya sabía.' : ''}`;
    }
    case 'se-pierde':
      return `Se pierde ${nombreDe(suceso.paquete)}. Nadie se entera.`;
    case 'devuelve':
      return `Ana se arrepiente y devuelve la butaca ${suceso.butaca}.`;
    case 'olvida':
      return `Ha pasado un rato, y la tienda tira ${IDENTIFICADOR} de su libreta.`;
    case 'no-procede':
      return 'Ahora no puede ocurrir eso.';
  }
}

function cambian(suceso: Suceso): readonly string[] {
  switch (suceso.tipo) {
    case 'sale':
      return ['ana', 'red', idDePaquete(peticion(suceso.intento))];
    case 'vende':
      return [
        'red',
        'tienda',
        idDePaquete(peticion(suceso.intento)),
        idDePaquete(respuesta(suceso.intento)),
        idDeButaca(suceso.butaca),
        ...(suceso.apunta ? ['tienda/libreta'] : []),
      ];
    case 'repetida':
      return ['red', idDePaquete(peticion(suceso.intento)), idDePaquete(respuesta(suceso.intento))];
    case 'contestan':
      return ['ana', 'red', idDePaquete(respuesta(suceso.intento))];
    case 'se-pierde':
      return ['red', idDePaquete(suceso.paquete)];
    case 'devuelve':
      return ['ana', 'tienda', idDeButaca(suceso.butaca)];
    case 'olvida':
      return ['tienda/libreta'];
    case 'no-procede':
      return [];
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-reintentar-con-identificador',
  iniciar,
  reducir,
  siguiente,
  alternativas,
  describir,
  narrar: (suceso) => ({ texto: contar(suceso), piezas: cambian(suceso) }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'de una compra sale una entrada como mucho, por muchas veces que se pida',
      exigible: ({ conIdentificador, olvida }) => conIdentificador && !olvida,
      seCumple: ({ entradas }) => entradas.length <= 1,
    },
    {
      nombre: 'lo que hay en la libreta es una butaca que se ha vendido',
      seCumple: ({ apuntada, entradas }) =>
        apuntada === null || entradas.some(({ butaca }) => butaca === apuntada),
    },
  ],
};

/** Lo de `tarde.py`: insiste, le contestan, la devuelve, y entonces llega la que se había quedado atascada. */
const TARDE: readonly Accion[] = [
  { tipo: 'pide' },
  { tipo: 'pide' },
  { tipo: 'llega', paquete: peticion(1) },
  { tipo: 'llega', paquete: respuesta(1) },
  { tipo: 'devuelve' },
  { tipo: 'llega', paquete: peticion(2) },
  { tipo: 'llega', paquete: respuesta(2) },
];
/** Tres intentos: llega antes el último, se pierde su respuesta y otro aparece cuando ya la ha devuelto. */
const REVUELTA: readonly Accion[] = [
  { tipo: 'pide' },
  { tipo: 'pide' },
  { tipo: 'pide' },
  { tipo: 'llega', paquete: peticion(3) },
  { tipo: 'se-pierde', paquete: respuesta(3) },
  { tipo: 'llega', paquete: peticion(1) },
  { tipo: 'llega', paquete: respuesta(1) },
  { tipo: 'devuelve' },
  { tipo: 'llega', paquete: peticion(2) },
  { tipo: 'llega', paquete: respuesta(2) },
];
const HISTORIA: Configuracion = {
  conIdentificador: true,
  intentos: 2,
  sePierden: false,
  seArrepiente: true,
  olvida: false,
  guion: TARDE,
};

export const mesaDeLosReintentos: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-reintentar-con-identificador',
    titulo: '¿Es otra compra, o la misma otra vez?',
    resumen:
      'Ana pide una entrada, insiste porque no le contestan y a veces la devuelve. Los paquetes llegan en el orden que tú quieras.',
    representa: [
      'Quien pide no puede distinguir si se ha perdido la petición o la respuesta, y en los dos casos insiste.',
      'Con el mismo identificador en todos los intentos, la tienda sabe que son la misma compra y contesta lo mismo.',
      'Una repetición que llega tarde encuentra la entrada devuelta, y se le contesta eso.',
      'Si la tienda ha tirado el identificador, la repetición le parece una compra nueva.',
    ],
    omite: [
      'La tienda hace las dos cosas a la vez, vender y apuntar. Lo que pasa si se muere entre una y otra está más arriba en el capítulo.',
      'Cuánto tiempo hay que guardar los identificadores. Aquí se tiran cuando tú digas.',
      'Que alguien mande el mismo identificador pidiendo otra cosa. La tienda del capítulo contesta con un error.',
    ],
    fuentes: [
      { recurso: '16_gui_2020_aws_builders_library_making_retries_safe_idempotent_apis', lugar: 'pp. 4 y 5' },
      { recurso: '16_gui_2020_aws_builders_library_making_retries_safe_idempotent_apis', lugar: 'pp. 7-8' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'llega-tras-devolver',
      titulo: 'Una repetición que llega cuando ya la ha devuelto',
      invitacion:
        'Ana pide la entrada dos veces, porque no le contestan. La segunda petición se atasca, y llega cuando ya ha devuelto la entrada.',
      configuracion: HISTORIA,
      horizonte: 7,
      fotogramas: [0, 2, 5, 7],
      comparar: {
        rotulos: ['Con identificador', 'Sin identificador'],
        configuracion: { ...HISTORIA, conIdentificador: false },
      },
      prediccion: {
        pregunta: '¿Cuántas entradas tiene Ana al final, después de haber devuelto la suya?',
        opciones: ['Ninguna en las dos', 'Ninguna con el identificador, y una sin él', 'Una en las dos'],
        segun: 'las-dos-historias',
        correcta: ([{ estado: con }, { estado: sin }]) =>
          aSuNombre(con) > 0 ? 2 : aSuNombre(sin) > 0 ? 1 : 0,
        explicacion: ([{ estado: con }, { estado: sin }]) =>
          `Sin identificador la tienda ha vendido ${sin.entradas.length}, porque la petición atascada le ha parecido una compra nueva. Con él ha vendido ${con.entradas.length}, y a la petición tardía le ha contestado que esa entrada está devuelta.`,
      },
    },
    {
      id: 'lo-ha-tirado',
      titulo: 'La tienda solo se acuerda un rato',
      invitacion:
        'La misma historia, con identificador. Entre la devolución y la petición atascada pasa un rato, y la tienda limpia su libreta.',
      configuracion: {
        ...HISTORIA,
        olvida: true,
        guion: [...TARDE.slice(0, 5), { tipo: 'olvida' }, ...TARDE.slice(5)],
      },
      horizonte: 8,
      fotogramas: [0, 5, 6, 8],
      prediccion: {
        pregunta: '¿Qué hace la tienda con la petición atascada?',
        opciones: ['Contesta que está devuelta', 'Vende otra entrada', 'Contesta con un error'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => (estado.entradas.length > 1 ? 1 : 0),
        explicacion: ([{ estado }]) =>
          `Vende la butaca ${estado.entradas.length}. Trae el identificador de siempre, pero ya no hay nada apuntado con lo que compararlo. Ana vuelve a tener una entrada que no quería.`,
      },
    },
    {
      id: 'en-cualquier-orden',
      titulo: 'Tres intentos, y la red hace lo que quiere',
      invitacion:
        'Ana puede pedirla hasta tres veces. Los paquetes llegan en cualquier orden, y algunos se pierden. Elige tú qué ocurre en cada paso.',
      configuracion: { ...HISTORIA, intentos: 3, sePierden: true, guion: REVUELTA },
      horizonte: 12,
      fotogramas: [0, 4, 7, 10],
      prediccion: {
        pregunta: '¿Hay algún orden en el que se vendan dos entradas, con el identificador puesto?',
        opciones: [
          'Sí, si las peticiones llegan muy seguidas',
          'Sí, si se pierde una respuesta',
          'No, en ninguno',
        ],
        segun: 'todas-las-historias',
        correcta: (finales) => (finales.some(({ estado }) => estado.entradas.length > 1) ? 0 : 2),
        explicacion: (finales) =>
          `En ninguna de las maneras de acabar hay más de ${Math.max(...finales.map(({ estado }) => estado.entradas.length))}. Se vende con la primera petición que llega, sea la que sea, y las demás encuentran el identificador apuntado. Lo que sí puede pasar es que se pierdan todas y Ana se quede sin entrada.`,
      },
    },
    {
      id: 'libre',
      titulo: 'Tu red y tu tienda',
      invitacion:
        'Quita el identificador o deja que la tienda lo tire, y busca el orden en el que Ana acaba con más entradas.',
      configuracion: {
        ...HISTORIA,
        intentos: 3,
        sePierden: true,
        olvida: true,
        guion: [...REVUELTA.slice(0, 8), { tipo: 'olvida' }, ...REVUELTA.slice(8)],
      },
      horizonte: 14,
      fotogramas: [0, 4, 8, 11],
    },
  ],
};

export default registrar(mesaDeLosReintentos);
