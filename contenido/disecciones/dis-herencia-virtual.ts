import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });

const texto = `struct Nodo : virtual Numerado {};
struct Observador : virtual Numerado {};
struct Celda : Nodo, Observador {
    Celda() : Numerado(7) {}
};
`;

const diseccion: Diseccion = {
  id: 'dis-herencia-virtual',
  titulo: 'Una base para repartir entre dos',
  pregunta: '¿Quién decide que se comparta, y quién la construye?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Los nodos y los observadores llevan número, y si un objeto es las dos cosas llevará uno solo. Una celda lo es, y lo construye ella con un 7.',
  tramos: {
    nodo: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 35 }],
    'nodo/virtual': [{ linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 22 }],
    'nodo/base': [{ linea: 1, columna: 23, lineaFinal: 1, columnaFinal: 31 }],
    observador: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 41 }],
    'observador/virtual': [{ linea: 2, columna: 21, lineaFinal: 2, columnaFinal: 28 }],
    celda: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 34 }],
    'celda/bases': [{ linea: 3, columna: 16, lineaFinal: 3, columnaFinal: 32 }],
    constructor: [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 29 }] as const,
    'constructor/base': [{ linea: 4, columna: 15, lineaFinal: 4, columnaFinal: 26 }],
  },
  piezas: [
    {
      id: 'nodo',
      padre: null,
      nombre: 'Un nodo con número',
      categoria: 'norma',
      queEs: 'Una clase que quiere un `Numerado` y acepta compartirlo.',
      porQue: 'Un nodo suelto también tiene el suyo.',
    },
    {
      id: 'nodo/virtual',
      padre: 'nodo',
      nombre: '`virtual`',
      categoria: 'norma',
      queEs: 'Dice que esta base se comparte con quien también la pida así.',
      porQue: 'Se escribe en la clase del medio, mucho antes de saber si alguien juntará las dos.',
      sinElla: 'La celda tendría dos números, uno del nodo y otro del observador.',
      termino: 'herencia-virtual',
      cita: cpp23('§11.7.2, párr. 4'),
    },
    {
      id: 'nodo/base',
      padre: 'nodo',
      nombre: 'La base que se comparte',
      categoria: 'norma',
      queEs: '`Numerado`, la clase que guarda el `id`.',
      porQue: 'No sabe que la comparten. En su código no cambia nada.',
      termino: 'clase-base',
    },
    {
      id: 'observador',
      padre: null,
      nombre: 'Un observador con número',
      categoria: 'norma',
      queEs: 'La otra clase que lo pide.',
      porQue: 'Sin una segunda no habría nada que compartir.',
    },
    {
      id: 'observador/virtual',
      padre: 'observador',
      nombre: 'El otro `virtual`',
      categoria: 'norma',
      queEs: 'La misma promesa, hecha por la otra rama.',
      porQue: 'Tienen que hacerla las dos.',
      sinElla: 'El observador llevaría el suyo aparte, y volvería a haber dos.',
    },
    {
      id: 'celda',
      padre: null,
      nombre: 'La clase que las junta',
      categoria: 'norma',
      queEs: 'Una clase que es nodo y es observador.',
      porQue: 'Aquí se cierra el diamante.',
    },
    {
      id: 'celda/bases',
      padre: 'celda',
      nombre: 'Sus dos bases',
      categoria: 'norma',
      queEs: 'Dos bases corrientes, sin `virtual`.',
      porQue: 'Lo que se comparte está más arriba, y ya lo han dicho ellas.',
      termino: 'herencia-multiple',
    },
    {
      id: 'constructor',
      padre: null,
      nombre: 'El constructor de la celda',
      categoria: 'norma',
      queEs: 'Prepara la base compartida antes que las otras dos.',
      porQue: 'Nodo y observador no se pondrían de acuerdo en cómo hacerlo.',
    },
    {
      id: 'constructor/base',
      padre: 'constructor',
      nombre: '`Numerado(7)`',
      categoria: 'norma',
      queEs: 'Construye una base que no es suya directamente.',
      porQue: 'La base virtual la construye la clase del objeto que se crea, esté a la altura que esté.',
      sinElla: 'Se usaría el constructor sin argumentos, y si no hay ninguno no compila.',
      cita: cpp23('§11.9.3, párr. 7 y 13'),
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'nodo/virtual',
      hacia: 'observador/virtual',
      explicacion: 'Con uno solo no se comparte nada.',
    },
    { tipo: 'controla', desde: 'nodo/virtual', hacia: 'nodo/base', explicacion: 'Decide que haya una.' },
    {
      tipo: 'precede',
      desde: 'nodo',
      hacia: 'celda',
      explicacion: 'Cuando se escribe el nodo no hay celdas.',
    },
    {
      tipo: 'precede',
      desde: 'observador',
      hacia: 'celda',
      explicacion: 'Ni cuando se escribe el observador.',
    },
    { tipo: 'apunta', desde: 'celda/bases', hacia: 'nodo', explicacion: 'La primera es esta.' },
    { tipo: 'apunta', desde: 'celda/bases', hacia: 'observador', explicacion: 'Y la segunda, esta.' },
    {
      tipo: 'alimenta',
      desde: 'constructor/base',
      hacia: 'nodo/base',
      explicacion: 'De aquí sale su valor.',
    },
    {
      tipo: 'describe',
      desde: 'constructor',
      hacia: 'celda',
      explicacion: 'Dice cómo empieza una celda.',
    },
  ],
  recorridos: [
    {
      id: 'compartir',
      titulo: 'De dos números a uno',
      pasos: [
        { pieza: 'nodo/virtual', texto: 'El nodo pide su número y acepta compartirlo.' },
        { pieza: 'observador/virtual', texto: 'El observador también.' },
        { pieza: 'celda/bases', texto: 'La celda es las dos cosas, y llevará uno solo.' },
        { pieza: 'constructor/base', texto: 'Alguien tiene que construirlo, y es ella.' },
      ],
    },
  ],
  fuentes: [cpp23('§11.7.2 y §11.9.3')],
};

export default diseccion;
