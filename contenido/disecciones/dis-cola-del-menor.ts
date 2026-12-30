import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const norma = (lugar: string) => ({ recurso: '07-spec-2026-wg21-cpp26-n5050', lugar });

const texto = `std::priority_queue<int, std::vector<int>, std::greater<>> cola;
`;

const diseccion: Diseccion = {
  id: 'dis-cola-del-menor',
  titulo: 'Una cola que da el menor',
  pregunta: '¿Por qué hay que escribir `greater` para que salga el más pequeño?',
  gramatica: 'cpp',
  texto,
  seLee:
    '`cola` es una cola de prioridad de enteros. Los guarda en un `std::vector`, y tiene más prioridad el menor.',
  fuentes: [norma('§23.6.4.1 y §26.8.8.1')],
  tramos: {
    tipo: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 59 }],
    'tipo/que': [{ linea: 1, columna: 21, lineaFinal: 1, columnaFinal: 24 }],
    'tipo/donde': [{ linea: 1, columna: 26, lineaFinal: 1, columnaFinal: 42 }],
    'tipo/orden': [{ linea: 1, columna: 44, lineaFinal: 1, columnaFinal: 58 }],
    nombre: [{ linea: 1, columna: 60, lineaFinal: 1, columnaFinal: 64 }],
  },
  piezas: [
    {
      id: 'tipo',
      padre: null,
      nombre: 'La cola',
      categoria: 'norma',
      queEs: 'Una clase que envuelve a un contenedor y solo deja meter, mirar el primero y sacarlo.',
      porQue: 'Si se pudiera tocar lo de dentro, alguien rompería el orden sin querer.',
      cita: norma('§23.6.4.1, párr. 1'),
      termino: 'cola-de-prioridad',
    },
    {
      id: 'tipo/que',
      padre: 'tipo',
      nombre: 'Qué guarda',
      categoria: 'norma',
      queEs: 'Enteros. Puede ser cualquier tipo que se pueda comparar.',
      porQue: 'Con parejas, como la distancia y el vértice, se compara antes lo primero.',
    },
    {
      id: 'tipo/donde',
      padre: 'tipo',
      nombre: 'Dónde los guarda',
      categoria: 'norma',
      queEs: 'Es lo que habría si no se pusiera nada. Hay que escribirlo para poder llegar al tercero.',
      porQue: 'Hace falta un contenedor con índices que crezca por el final. También vale `std::deque`.',
      sinElla: 'No compilaría, porque `std::greater<>` ocuparía el sitio del contenedor.',
      cita: norma('§23.6.4.1, párr. 1'),
      termino: 'vector-dinamico',
    },
    {
      id: 'tipo/orden',
      padre: 'tipo',
      nombre: 'Quién va antes',
      categoria: 'norma',
      queEs: 'Una función que dice si un número es mayor que otro.',
      porQue:
        'La cola saca el último según el orden que le den. Con el de siempre, el último es el mayor. Dándole la vuelta, el menor.',
      sinElla: 'Daría el mayor.',
      cita: norma('§26.8.8.1, párr. 1'),
    },
    {
      id: 'nombre',
      padre: null,
      nombre: 'El nombre',
      categoria: 'norma',
      queEs: 'Una cola vacía.',
      porQue: 'Si ya se tienen los números, se le pueden dar aquí, y los coloca todos de una vez.',
      cita: norma('§23.6.4.2, párr. 2'),
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'tipo/orden',
      hacia: 'tipo/donde',
      explicacion: 'Decide quién ocupa la primera casilla.',
    },
    {
      tipo: 'describe',
      desde: 'tipo/que',
      hacia: 'tipo/donde',
      explicacion: 'Lo que guarda el contenedor tiene que ser lo mismo que guarda la cola.',
    },
    {
      tipo: 'describe',
      desde: 'tipo',
      hacia: 'nombre',
      explicacion: 'Dos colas con distinto orden son de dos tipos distintos.',
    },
  ],
  recorridos: [
    {
      id: 'del-mayor-al-menor',
      titulo: 'Del mayor al menor',
      pasos: [
        { pieza: 'tipo/que', texto: 'Con esto bastaría para una cola que diera el mayor.' },
        { pieza: 'tipo/orden', texto: 'Para que dé el menor hay que cambiar el orden, que va el tercero.' },
        { pieza: 'tipo/donde', texto: 'Y para llegar al tercero hay que escribir el segundo.' },
        { pieza: 'nombre', texto: 'Desde aquí se usa igual que las demás.' },
      ],
    },
  ],
};

export default diseccion;
