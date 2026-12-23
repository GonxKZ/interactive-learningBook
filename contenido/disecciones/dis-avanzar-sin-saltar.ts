import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const slotin = (lugar: string) => ({ recurso: 'slotin-2022-alg-10_binary_search_eytzinger', lugar });

const texto = `const std::size_t mitad = n / 2;
base += (base[mitad - 1] < x) * mitad;
n -= mitad;
`;

const diseccion: Diseccion = {
  id: 'dis-avanzar-sin-saltar',
  titulo: 'Una vuelta sin `if`',
  pregunta: '¿Cómo se elige una mitad u otra sin que el programa se bifurque?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Si la última clave de la primera mitad es menor que la buscada, avanza media lista. Si no, no avances. En los dos casos, lo que queda es la mitad.',
  fuentes: [slotin('«Removing Branches»')],
  tramos: {
    mitad: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 33 }],
    avance: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 39 }],
    'avance/clave': [{ linea: 2, columna: 10, lineaFinal: 2, columnaFinal: 25 }],
    'avance/comparacion': [{ linea: 2, columna: 9, lineaFinal: 2, columnaFinal: 30 }],
    'avance/cuanto': [{ linea: 2, columna: 31, lineaFinal: 2, columnaFinal: 38 }],
    quedan: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 12 }],
  },
  piezas: [
    {
      id: 'mitad',
      padre: null,
      nombre: 'La mitad',
      categoria: 'norma',
      queEs: 'Cuántas claves tiene la primera mitad, redondeando hacia abajo.',
      porQue: 'Se calcula una vez y se usa en las tres líneas.',
    },
    {
      id: 'avance',
      padre: null,
      nombre: 'El avance',
      categoria: 'norma',
      queEs: '`base` señala al principio de lo que queda por mirar, y avanza `mitad` casillas o ninguna.',
      porQue: 'Las dos posibilidades son la misma operación con otro número.',
      sinElla: 'La búsqueda acabaría siempre en la primera clave.',
      cita: slotin('«Removing Branches»'),
    },
    {
      id: 'avance/clave',
      padre: 'avance',
      nombre: 'La última de la primera mitad',
      categoria: 'norma',
      queEs: 'La clave con la que se compara. Los índices empiezan en 0, y por eso el −1.',
      porQue: 'Si ella es menor que la buscada, también lo son todas las de su mitad.',
    },
    {
      id: 'avance/comparacion',
      padre: 'avance',
      nombre: 'La comparación',
      categoria: 'norma',
      queEs: 'Un `bool`, que al multiplicarlo vale 1 o 0.',
      porQue: 'Convierte la respuesta en un número con el que se puede hacer cuentas.',
      sinElla: 'Habría que preguntar con un `if`, y el compilador casi seguro pondría un salto.',
      detalle: [
        'No es una garantía. El compilador puede convertir la multiplicación en un salto, y Clang lo hace.',
      ],
    },
    {
      id: 'avance/cuanto',
      padre: 'avance',
      nombre: 'Por la mitad',
      categoria: 'norma',
      queEs: 'Un 1 por `mitad` es `mitad`, y un 0 por `mitad` es 0.',
      porQue: 'GCC no llega a multiplicar. Pone el 0 o la mitad con una instrucción que elige.',
    },
    {
      id: 'quedan',
      padre: null,
      nombre: 'Lo que queda',
      categoria: 'norma',
      queEs: 'Lo que había menos `mitad`, que es la otra mitad o una más.',
      porQue:
        'No depende de la comparación, así que el número de vueltas es siempre el mismo y el salto del bucle se adivina.',
      detalle: ['Si había que quedarse con la mitad pequeña, se mira una clave de más. No hace daño.'],
      cita: slotin('«Removing Branches»'),
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'mitad',
      hacia: 'avance/cuanto',
      explicacion: 'Es lo que se avanza si hay que avanzar.',
    },
    {
      tipo: 'alimenta',
      desde: 'avance/clave',
      hacia: 'avance/comparacion',
      explicacion: 'Es la única lectura de la vuelta, y la que puede tardar.',
    },
    {
      tipo: 'controla',
      desde: 'avance/comparacion',
      hacia: 'avance/cuanto',
      explicacion: 'Lo deja como está o lo convierte en 0.',
    },
    {
      tipo: 'alimenta',
      desde: 'mitad',
      hacia: 'quedan',
      explicacion: 'Se resta lo mismo en los dos casos.',
    },
    {
      tipo: 'controla',
      desde: 'avance',
      hacia: 'avance/clave',
      explicacion:
        'La clave de la vuelta siguiente depende de dónde haya quedado `base`, y hay que esperarla.',
    },
  ],
  recorridos: [
    {
      id: 'una-vuelta',
      titulo: 'Buscar el 13 entre 2, 4, 6 y 14',
      pasos: [
        { pieza: 'mitad', texto: 'Hay cuatro claves. La mitad son dos.' },
        { pieza: 'avance/clave', texto: '`base[1]` es el 4.' },
        { pieza: 'avance/comparacion', texto: '4 es menor que 13. Sale un 1.' },
        { pieza: 'avance', texto: '`base` avanza dos casillas y señala al 6.' },
        { pieza: 'quedan', texto: 'Quedan dos claves, el 6 y el 14.' },
      ],
    },
  ],
};

export default diseccion;
