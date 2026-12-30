import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const texto = `struct Chispa {
    int queda = 0;
    union {
        Viva viva;
        std::uint32_t siguiente;
    };
    Chispa() : siguiente{0} {}
};
`;

const diseccion: Diseccion = {
  id: 'dis-chispa-viva-o-apagada',
  titulo: 'Una chispa que se convierte en un eslabón',
  pregunta: '¿Qué hay escrito en los 24 bytes de una chispa, y quién lo decide?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Una chispa es lo que le queda de vida y, en el mismo sitio, o lo que necesita estando encendida o el número de la siguiente apagada. Nace apagada.',
  tramos: {
    queda: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 19 }],
    union: [{ linea: 3, columna: 5, lineaFinal: 6, columnaFinal: 7 }],
    'union/viva': [{ linea: 4, columna: 9, lineaFinal: 4, columnaFinal: 19 }],
    'union/siguiente': [{ linea: 5, columna: 9, lineaFinal: 5, columnaFinal: 33 }],
    nace: [{ linea: 7, columna: 5, lineaFinal: 7, columnaFinal: 31 }],
  },
  piezas: [
    {
      id: 'queda',
      padre: null,
      nombre: 'Los fotogramas que le quedan',
      categoria: 'norma',
      queEs: 'Un `int`. Mientras no sea cero, la chispa está encendida.',
      porQue: 'La unión no recuerda qué se guardó en ella. Alguien de fuera lo tiene que saber.',
      detalle: ['Está en los bytes 0 a 3, y nunca se comparte.'],
      sinElla: 'Se podría leer una posición donde hay un número de casilla.',
    },
    {
      id: 'union',
      padre: null,
      nombre: 'Una cosa o la otra',
      categoria: 'norma',
      queEs: 'Dos miembros que empiezan en el mismo byte. Mide lo que el mayor, que son 20.',
      porQue: 'Una chispa está encendida o apagada, y no las dos cosas.',
      detalle: ['No tiene nombre, así que se escribe `c.viva` y no hace falta otro punto.'],
      sinElla: 'Harían falta 4 bytes más en cada chispa, o una lista aparte.',
      termino: 'union',
    },
    {
      id: 'union/viva',
      padre: 'union',
      nombre: 'Lo que necesita encendida',
      categoria: 'norma',
      queEs: 'La posición, la velocidad y el color. Cuatro `float` y un número, 20 bytes.',
      porQue: 'Es lo que se lee en cada fotograma para moverla y pintarla.',
      sinElla: 'No habría chispa.',
    },
    {
      id: 'union/siguiente',
      padre: 'union',
      nombre: 'La siguiente apagada',
      categoria: 'norma',
      queEs: 'El número de otra casilla del array. Usa los 4 primeros bytes de los 20.',
      porQue: 'De una chispa apagada nadie mira la posición, y ese sitio está libre.',
      detalle: ['Con un puntero serían 8 bytes, y la chispa crecería de 24 a 32 por la alineación.'],
      sinElla: 'Para encontrar una apagada habría que ir mirándolas.',
    },
    {
      id: 'nace',
      padre: null,
      nombre: 'Nace apagada',
      categoria: 'norma',
      queEs: 'Un constructor que dice cuál de los dos miembros hay al principio.',
      porQue: 'Con una unión dentro, conviene decir con cuál se empieza. Aquí, con el número.',
      detalle: ['Después, la reserva escribe en cada una el número de la de al lado.'],
      sinElla: 'La unión empezaría sin ninguno de los dos.',
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'queda',
      hacia: 'union',
      explicacion: 'Con cero hay un número de casilla. Con otra cosa, una chispa encendida.',
    },
    {
      tipo: 'equivale',
      desde: 'union/viva',
      hacia: 'union/siguiente',
      explicacion: 'Empiezan en el mismo byte. Escribir una borra la otra.',
    },
    {
      tipo: 'precede',
      desde: 'nace',
      hacia: 'union/siguiente',
      explicacion: 'Al crear el array, todas las casillas tienen un número y ninguna está encendida.',
    },
  ],
  recorridos: [
    {
      id: 'una-vida',
      titulo: 'De apagada a encendida y otra vez apagada',
      pasos: [
        { pieza: 'nace', texto: 'El array se crea con todas apagadas.' },
        { pieza: 'union/siguiente', texto: 'Mientras lo está, guarda qué otra apagada va detrás.' },
        {
          pieza: 'union/viva',
          texto:
            'Al encenderla se lee ese número, se apunta como la primera libre, y encima se escribe la posición.',
        },
        { pieza: 'queda', texto: 'En cada fotograma baja uno.' },
        {
          pieza: 'union',
          texto:
            'Al llegar a cero, la posición ya no vale, y en su sitio se escribe el número de la que era la primera.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: '15_lib_2014_nystrom_gpp_object_pool', lugar: '«A free list»' }],
};

export default diseccion;
