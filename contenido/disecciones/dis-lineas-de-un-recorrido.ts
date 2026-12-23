import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const texto = `for (std::size_t sale = 0; sale < entran; ++sale) {
    const std::uint32_t v = cola[sale];
    for (std::uint32_t k = g.inicio[v]; k < g.inicio[v + 1]; ++k) {
        const std::uint32_t w = g.vecinos[k];
        if (padre[w] == NADIE) {
            padre[w] = v;
            cola[entran++] = w;
        }
    }
}
`;

const diseccion: Diseccion = {
  id: 'dis-lineas-de-un-recorrido',
  titulo: 'Lo que toca cada vuelta',
  pregunta: 'De todo lo que lee y escribe este bucle, ¿qué sale caro?',
  gramatica: 'cpp',
  texto: texto,
  seLee:
    'Mientras quede alguien en la cola, saca el primero y mira a sus vecinos. A los que no se habían visto les apunta por quién se ha llegado y los mete en la cola.',
  fuentes: [
    {
      recurso: 'mit-6172-2018-lec22',
      lugar: 'p. 22 y 23',
    },
  ],
  tramos: {
    fuera: [
      {
        linea: 1,
        columna: 1,
        lineaFinal: 10,
        columnaFinal: 2,
      },
    ],
    'fuera/quedan': [
      {
        linea: 1,
        columna: 28,
        lineaFinal: 1,
        columnaFinal: 41,
      },
    ],
    'fuera/sacar': [
      {
        linea: 2,
        columna: 29,
        lineaFinal: 2,
        columnaFinal: 39,
      },
    ],
    'fuera/dentro': [
      {
        linea: 3,
        columna: 5,
        lineaFinal: 9,
        columnaFinal: 6,
      },
    ],
    'fuera/dentro/empieza': [
      {
        linea: 3,
        columna: 28,
        lineaFinal: 3,
        columnaFinal: 39,
      },
    ],
    'fuera/dentro/acaba': [
      {
        linea: 3,
        columna: 45,
        lineaFinal: 3,
        columnaFinal: 60,
      },
    ],
    'fuera/dentro/vecino': [
      {
        linea: 4,
        columna: 33,
        lineaFinal: 4,
        columnaFinal: 45,
      },
    ],
    'fuera/dentro/nuevo': [
      {
        linea: 5,
        columna: 13,
        lineaFinal: 5,
        columnaFinal: 30,
      },
    ],
    'fuera/dentro/apuntar': [
      {
        linea: 6,
        columna: 13,
        lineaFinal: 6,
        columnaFinal: 25,
      },
    ],
    'fuera/dentro/meter': [
      {
        linea: 7,
        columna: 13,
        lineaFinal: 7,
        columnaFinal: 31,
      },
    ],
  },
  piezas: [
    {
      id: 'fuera',
      padre: null,
      nombre: 'La vuelta de fuera',
      categoria: 'ilustracion',
      queEs: 'Se da una vez por vértice.',
      porQue: 'Cada uno entra en la cola una sola vez.',
      cita: {
        recurso: 'mit-6172-2018-lec22',
        lugar: 'p. 22',
      },
    },
    {
      id: 'fuera/quedan',
      padre: 'fuera',
      nombre: '¿Queda alguien?',
      categoria: 'ilustracion',
      queEs: 'Compara dos números que están en registros.',
      porQue: 'La cola se acaba cuando el que sale alcanza al que entra.',
    },
    {
      id: 'fuera/sacar',
      padre: 'fuera',
      nombre: 'Sacar de la cola',
      categoria: 'ilustracion',
      queEs: 'Lee la casilla siguiente a la de antes.',
      porQue: 'En una línea de 64 bytes caben dieciséis. Se trae una cada dieciséis vértices, n/16 en total.',
      cita: {
        recurso: 'mit-6172-2018-lec22',
        lugar: 'p. 23',
      },
    },
    {
      id: 'fuera/dentro',
      padre: 'fuera',
      nombre: 'La vuelta de dentro',
      categoria: 'ilustracion',
      queEs: 'Se da una vez por arista.',
      porQue: 'Son muchas más que las de fuera, y aquí se va casi todo el tiempo.',
    },
    {
      id: 'fuera/dentro/empieza',
      padre: 'fuera/dentro',
      nombre: 'Dónde empiezan sus vecinos',
      categoria: 'ilustracion',
      queEs: 'Salta a la casilla del vértice que acaba de salir.',
      porQue:
        'Los vértices salen en un orden que no tiene que ver con sus números. Se cuenta una línea por cada uno, n.',
      cita: {
        recurso: 'mit-6172-2018-lec22',
        lugar: 'p. 23',
      },
    },
    {
      id: 'fuera/dentro/acaba',
      padre: 'fuera/dentro',
      nombre: 'Dónde acaban',
      categoria: 'ilustracion',
      queEs: 'La casilla de al lado.',
      porQue: 'Casi siempre está en la misma línea que la otra y no cuesta nada más.',
    },
    {
      id: 'fuera/dentro/vecino',
      padre: 'fuera/dentro',
      nombre: 'El vecino',
      categoria: 'ilustracion',
      queEs: 'Lee seguidos los de este vértice.',
      porQue:
        'Hay que ir hasta donde empiezan, y desde ahí se aprovecha cada línea. Entre unas cosas y otras, 2n + m/16 como mucho.',
      cita: {
        recurso: 'mit-6172-2018-lec22',
        lugar: 'p. 23',
      },
    },
    {
      id: 'fuera/dentro/nuevo',
      padre: 'fuera/dentro',
      nombre: '¿Se había visto?',
      categoria: 'ilustracion',
      queEs: 'Salta a la casilla del vecino, que puede ser cualquiera.',
      porQue: 'Una línea por arista, m. Es lo más caro con diferencia.',
      cita: {
        recurso: 'mit-6172-2018-lec22',
        lugar: 'p. 22 y 23',
      },
      sinElla:
        'Un vértice entraría en la cola una vez por cada vecino, y en un grafo con ciclos no se acabaría nunca.',
    },
    {
      id: 'fuera/dentro/apuntar',
      padre: 'fuera/dentro',
      nombre: 'Apuntar quién lo ha encontrado',
      categoria: 'ilustracion',
      queEs: 'Escribe donde se acaba de mirar.',
      porQue: 'La línea ya está en la caché. Sale gratis.',
    },
    {
      id: 'fuera/dentro/meter',
      padre: 'fuera/dentro',
      nombre: 'Meterlo en la cola',
      categoria: 'ilustracion',
      queEs: 'Escribe detrás del último.',
      porQue: 'Otra vez seguido. Una línea cada dieciséis vértices, n/16.',
      cita: {
        recurso: 'mit-6172-2018-lec22',
        lugar: 'p. 23',
      },
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'fuera/sacar',
      hacia: 'fuera/dentro/empieza',
      explicacion: 'El número que sale es la casilla que se mira.',
    },
    {
      tipo: 'controla',
      desde: 'fuera/quedan',
      hacia: 'fuera/sacar',
      explicacion: 'Si no queda nadie, se ha terminado.',
    },
    {
      tipo: 'precede',
      desde: 'fuera/dentro/empieza',
      hacia: 'fuera/dentro/acaba',
      explicacion: 'Entre las dos dicen cuántas vueltas se dan.',
    },
    {
      tipo: 'controla',
      desde: 'fuera/dentro/acaba',
      hacia: 'fuera/dentro',
      explicacion: 'Al llegar ahí se pasa al vértice siguiente.',
    },
    {
      tipo: 'alimenta',
      desde: 'fuera/dentro/vecino',
      hacia: 'fuera/dentro/nuevo',
      explicacion: 'El vecino es la casilla que se mira.',
    },
    {
      tipo: 'controla',
      desde: 'fuera/dentro/nuevo',
      hacia: 'fuera/dentro/apuntar',
      explicacion: 'Solo la primera vez.',
    },
    {
      tipo: 'alimenta',
      desde: 'fuera/dentro/meter',
      hacia: 'fuera/sacar',
      explicacion: 'Lo que entra por un lado sale más tarde por el otro.',
    },
  ],
  recorridos: [
    {
      id: 'lo-caro',
      titulo: 'De lo barato a lo caro',
      pasos: [
        {
          pieza: 'fuera/sacar',
          texto: 'Va seguido. Una línea para dieciséis vértices.',
        },
        {
          pieza: 'fuera/dentro/meter',
          texto: 'Va seguido también, por el otro extremo.',
        },
        {
          pieza: 'fuera/dentro/empieza',
          texto: 'Un salto por vértice.',
        },
        {
          pieza: 'fuera/dentro/vecino',
          texto: 'Otro salto por vértice, y luego seguido.',
        },
        {
          pieza: 'fuera/dentro/nuevo',
          texto: 'Un salto por arista.',
        },
      ],
    },
  ],
};

export default diseccion;
