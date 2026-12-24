import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const GREGG = (lugar: string) => ({ recurso: 'gregg-2026-cpu-flamegraphs', lugar });
const WIKI = (lugar: string) => ({ recurso: 'perfwiki-2026-tutorial', lugar });

const texto = `perf record -F 99 -a -g -- sleep 60
`;

const diseccion: Diseccion = {
  id: 'dis-orden-de-perf',
  titulo: 'La orden con la que se suele empezar',
  pregunta: '¿Qué pide cada parte de esta línea?',
  gramatica: 'bash',
  texto,
  seLee:
    'Apunta por dónde va cada procesador 99 veces por segundo, con la pila entera, mientras dura un programa que duerme un minuto.',
  tramos: {
    grabar: [{ linea: 1, columna: 6, lineaFinal: 1, columnaFinal: 12 }],
    frecuencia: [{ linea: 1, columna: 13, lineaFinal: 1, columnaFinal: 18 }],
    todos: [{ linea: 1, columna: 19, lineaFinal: 1, columnaFinal: 21 }],
    pilas: [{ linea: 1, columna: 22, lineaFinal: 1, columnaFinal: 24 }],
    duracion: [{ linea: 1, columna: 25, lineaFinal: 1, columnaFinal: 36 }],
  },
  piezas: [
    {
      id: 'grabar',
      padre: null,
      nombre: '`record`',
      categoria: 'implementacion',
      queEs: 'La orden de guardar las muestras en un archivo, que se llama `perf.data`.',
      porQue:
        'Mirar las muestras cuesta mucho más que tomarlas, y se deja para cuando el programa ha acabado.',
      sinElla: 'Con `stat` en su lugar solo se cuentan los sucesos, y no se sabe en qué función han pasado.',
      cita: WIKI('«Sampling with perf record»'),
    },
    {
      id: 'frecuencia',
      padre: null,
      nombre: '`-F 99`',
      categoria: 'implementacion',
      queEs: 'Cuántas muestras por segundo se toman en cada procesador.',
      porQue:
        'Muchas cosas del sistema pasan cien o mil veces por segundo. Con 99 las muestras no caen siempre en el mismo momento de esas tareas.',
      sinElla: 'La versión del manual toma mil por segundo.',
      cita: GREGG('«4.3. DTrace», último párrafo'),
    },
    {
      id: 'todos',
      padre: null,
      nombre: '`-a`',
      categoria: 'implementacion',
      queEs: 'Mirar en todos los procesadores, ejecuten lo que ejecuten.',
      porQue: 'El que estorba puede ser otro programa.',
      sinElla: 'Se miraría solo el programa que se lanza, y aquí ese programa es `sleep`.',
      cita: GREGG('«4.1. Linux perf»'),
    },
    {
      id: 'pilas',
      padre: null,
      nombre: '`-g`',
      categoria: 'implementacion',
      queEs: 'Guardar la pila de llamadas entera en cada muestra.',
      porQue: 'Con la función suelta no se sabe quién la llamó.',
      sinElla:
        'Saldría una lista de funciones con su tiempo propio, y no se podría dibujar un gráfico de llamas.',
      cita: GREGG('«4.1. Linux perf»'),
    },
    {
      id: 'duracion',
      padre: null,
      nombre: '`-- sleep 60`',
      categoria: 'implementacion',
      queEs: 'El programa que se lanza. Mientras dure, se toman muestras.',
      porQue: 'Con `-a` se mira la máquina entera, y hace falta algo que diga cuándo parar.',
      sinElla: 'Habría que cortar la grabación a mano.',
      cita: GREGG('«4.1. Linux perf»'),
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'duracion',
      hacia: 'grabar',
      explicacion: 'La grabación dura lo que dure ese programa.',
    },
    {
      tipo: 'necesita',
      desde: 'todos',
      hacia: 'duracion',
      explicacion: 'Al mirar la máquina entera no hay un programa que diga cuándo se ha acabado.',
    },
    {
      tipo: 'controla',
      desde: 'frecuencia',
      hacia: 'grabar',
      explicacion: 'Con más muestras por segundo hay más detalle, y también se estorba más.',
    },
    {
      tipo: 'alimenta',
      desde: 'pilas',
      hacia: 'grabar',
      explicacion: 'Cada muestra guardada lleva la pila entera, y el archivo crece con ellas.',
    },
  ],
  recorridos: [
    {
      id: 'un-minuto',
      titulo: 'Un minuto de la máquina',
      pasos: [
        { pieza: 'duracion', texto: 'Se lanza un programa que no hace nada durante un minuto.' },
        { pieza: 'todos', texto: 'Mientras tanto se mira lo que hacen todos los procesadores.' },
        { pieza: 'frecuencia', texto: 'Cada uno se interrumpe 99 veces por segundo.' },
        { pieza: 'pilas', texto: 'En cada interrupción se recorre la pila.' },
        { pieza: 'grabar', texto: 'Y todo acaba en un archivo que se lee después.' },
      ],
    },
  ],
  fuentes: [GREGG('«4.1. Linux perf»'), WIKI('«Sampling with perf record»')],
};

export default diseccion;
