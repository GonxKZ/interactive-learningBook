import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const DREPPER = 'drepper-2007-memory';

const diseccion: Diseccion = {
  id: 'dis-tiempos-de-la-memoria',
  titulo: 'La ristra de números de un módulo',
  pregunta: '¿Qué operación mide cada número, y en qué unidad?',
  gramatica: 'txt',
  texto: '2-3-2-8-T1',
  seLee:
    'Dos ciclos para sacar una columna, tres para abrir una fila, dos para cerrarla, ocho que tiene que seguir abierta como mínimo y una orden en cada ciclo.',
  tramos: {
    ristra: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 11 }],
    'ristra/cl': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 2 }],
    'ristra/trcd': [{ linea: 1, columna: 3, lineaFinal: 1, columnaFinal: 4 }],
    'ristra/trp': [{ linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 6 }],
    'ristra/tras': [{ linea: 1, columna: 7, lineaFinal: 1, columnaFinal: 8 }],
    'ristra/t': [{ linea: 1, columna: 9, lineaFinal: 1, columnaFinal: 11 }],
  },
  piezas: [
    {
      id: 'ristra',
      padre: null,
      nombre: 'La ristra entera',
      ingles: 'w-x-y-z-T',
      categoria: 'implementacion',
      queEs: 'Las cinco esperas que más pesan al leer de un módulo, siempre en este orden.',
      porQue:
        'Con ellas se puede calcular cuánto tarda una lectura en cada caso. Hay muchas más esperas, y casi nunca cambian la cuenta.',
      detalle: [
        'Los números son ciclos del reloj de la memoria. Un módulo con un reloj más rápido puede llevar números más grandes y tardar lo mismo.',
      ],
      cita: { recurso: DREPPER, lugar: '§2.2.2, p. 9' },
    },
    {
      id: 'ristra/cl',
      padre: 'ristra',
      nombre: '`CL`, de pedir la columna a tenerla',
      ingles: 'CAS latency',
      categoria: 'implementacion',
      queEs: 'Lo que tarda en salir el primer dato desde que se pide una columna de la fila abierta.',
      porQue: 'Hay que elegir los bits en el búfer de fila y llevarlos hasta las patas del chip.',
      detalle: ['Es el único que se paga siempre. Con la fila ya abierta, es lo único que se paga.'],
      cita: { recurso: DREPPER, lugar: '§2.2.1, p. 8, y §2.2.2, p. 9' },
    },
    {
      id: 'ristra/trcd',
      padre: 'ristra',
      nombre: '`tRCD`, de abrir la fila a poder leerla',
      ingles: 'RAS-to-CAS delay',
      categoria: 'implementacion',
      queEs: 'Lo que hay que esperar entre la orden de abrir una fila y la de leer una de sus columnas.',
      porQue:
        'Las celdas tienen que repartir su carga con las líneas de bit, y los amplificadores tienen que decidir qué había en cada una.',
      sinElla: 'Se leería un dato que todavía no está decidido.',
      cita: { recurso: DREPPER, lugar: '§2.2.1, p. 8, y §2.2.2, p. 9' },
    },
    {
      id: 'ristra/trp',
      padre: 'ristra',
      nombre: '`tRP`, cerrar',
      ingles: 'row precharge',
      categoria: 'implementacion',
      queEs: 'Lo que tarda el banco en cerrar una fila y quedar listo para abrir otra.',
      porQue:
        'Las líneas de bit han acabado en un 1 o en un 0 claros. Hay que devolverlas a media tensión, porque si no, taparían la señal de la fila siguiente.',
      sinElla: 'La fila nueva se leería encima de los restos de la anterior.',
      cita: { recurso: DREPPER, lugar: '§2.2.2, p. 9' },
    },
    {
      id: 'ristra/tras',
      padre: 'ristra',
      nombre: '`tRAS`, abierta como mínimo',
      ingles: 'active to precharge delay',
      categoria: 'implementacion',
      queEs: 'El tiempo que la fila tiene que seguir abierta antes de que se pueda cerrar.',
      porQue:
        'Leer ha dejado las celdas a medias. Mientras la fila sigue abierta, los amplificadores las vuelven a escribir.',
      sinElla: 'La fila se cerraría con las celdas a medio cargar, y se perdería el dato.',
      detalle: [
        'En este ejemplo son 8 ciclos, y abrir, leer y cerrar solo suman 7. Si de la fila se quiere una única columna, hay que esperar un ciclo de más antes de cerrarla.',
      ],
      cita: { recurso: DREPPER, lugar: '§2.2.2, p. 9' },
    },
    {
      id: 'ristra/t',
      padre: 'ristra',
      nombre: '`T1`, una orden por ciclo',
      ingles: 'command rate',
      categoria: 'implementacion',
      queEs: 'Cada cuántos ciclos acepta el módulo una orden nueva. Con `T1`, en todos.',
      porQue:
        'Las órdenes de los demás bancos van por los mismos cables, y tienen que caber entre las de este.',
      cita: { recurso: DREPPER, lugar: '§2.2.1, p. 8, y §2.2.2, p. 9' },
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'ristra/t',
      hacia: 'ristra/cl',
      explicacion: 'La orden tiene que salir para que empiece a contar la espera de la columna.',
    },
    {
      tipo: 'precede',
      desde: 'ristra/trp',
      hacia: 'ristra/trcd',
      explicacion: 'Si hay otra fila abierta, primero se cierra y después se abre la que hace falta.',
    },
    {
      tipo: 'precede',
      desde: 'ristra/trcd',
      hacia: 'ristra/cl',
      explicacion: 'La columna no se puede pedir hasta que la fila está en los amplificadores.',
    },
    {
      tipo: 'espera',
      desde: 'ristra/trp',
      hacia: 'ristra/tras',
      explicacion: 'No se puede empezar a cerrar hasta que las celdas han recuperado su carga.',
    },
    {
      tipo: 'compite',
      desde: 'ristra/tras',
      hacia: 'ristra/trcd',
      explicacion:
        'Empiezan a contar a la vez, con la orden de abrir. Una pone el momento en que ya se puede leer y la otra el momento en que ya se puede cerrar.',
    },
  ],
  recorridos: [
    {
      id: 'acierto',
      titulo: 'Tu fila ya está abierta',
      pasos: [
        { pieza: 'ristra/t', texto: 'La orden de leer sale en el ciclo siguiente, sin esperas.' },
        { pieza: 'ristra/cl', texto: 'La columna tarda 2 ciclos en salir, y no hay nada más que pagar.' },
      ],
    },
    {
      id: 'conflicto',
      titulo: 'Está abierta la fila de otro',
      pasos: [
        {
          pieza: 'ristra/tras',
          texto: 'Si la otra fila se acaba de abrir, hay que esperar a que cumpla sus 8 ciclos.',
        },
        { pieza: 'ristra/trp', texto: 'Cerrarla cuesta 2.' },
        { pieza: 'ristra/trcd', texto: 'Abrir la tuya, 3.' },
        {
          pieza: 'ristra/cl',
          texto: 'Y sacar la columna, otros 2. Son 7 ciclos, más lo que se haya esperado.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: DREPPER, lugar: '§2.2.1 y §2.2.2, pp. 8-9' }],
};

export default diseccion;
