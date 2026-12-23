import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `std::cout << siguiente() << siguiente();
`;

const diseccion: Diseccion = {
  id: 'dis-cout-encadenado',
  titulo: 'Una línea de `cout`',
  pregunta: '¿Cuántas llamadas hay, y cuál va primero?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Se manda a cout lo que devuelve siguiente, y a lo que da eso se le manda otra vez lo que devuelve siguiente.',
  tramos: {
    flujo: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 10 }],
    primera: [{ linea: 1, columna: 14, lineaFinal: 1, columnaFinal: 25 }],
    'un-operador': [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 13 }],
    segunda: [{ linea: 1, columna: 29, lineaFinal: 1, columnaFinal: 40 }],
    'otro-operador': [{ linea: 1, columna: 26, lineaFinal: 1, columnaFinal: 28 }],
  },
  piezas: [
    {
      id: 'flujo',
      padre: null,
      nombre: '`std::cout`',
      categoria: 'norma',
      queEs: 'El objeto al que se escribe.',
      porQue: 'Está en el fondo del árbol, a la izquierda del todo.',
    },
    {
      id: 'primera',
      padre: null,
      nombre: 'La primera llamada',
      categoria: 'norma',
      queEs: 'El operando derecho del primer `<<`.',
      porQue: 'Está dentro del operando izquierdo del segundo, así que acaba antes de que empiece la otra.',
      detalle: ['En C++14 no se sabía.'],
      termino: 'secuenciado-antes',
      cita: { recurso: CPP23, lugar: '§7.6.7, párr. 4' },
    },
    {
      id: 'un-operador',
      padre: null,
      nombre: 'El primer `<<`',
      categoria: 'norma',
      queEs: 'Una llamada a una función `operator<<`, que escribe y devuelve el mismo flujo.',
      porQue: 'Lo que devuelve es el operando izquierdo del siguiente.',
      capitulo: 'operadores',
      cita: { recurso: CPP23, lugar: '§12.2.2.3, párr. 2' },
    },
    {
      id: 'segunda',
      padre: null,
      nombre: 'La segunda llamada',
      categoria: 'norma',
      queEs: 'El operando derecho del segundo `<<`.',
      porQue: 'El lado izquierdo entero va antes, con todo lo que tenga dentro.',
      cita: { recurso: CPP23, lugar: '§7.6.7, párr. 4' },
    },
    {
      id: 'otro-operador',
      padre: null,
      nombre: 'El segundo `<<`',
      categoria: 'norma',
      queEs: 'Lo que se hace al final.',
      porQue: '`<<` agrupa por la izquierda. La línea es `(cout << siguiente()) << siguiente()`.',
      cita: { recurso: CPP23, lugar: '§7.6.7, párr. 1' },
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'flujo', hacia: 'un-operador', explicacion: 'Es donde se escribe.' },
    { tipo: 'alimenta', desde: 'primera', hacia: 'un-operador', explicacion: 'Es lo que se escribe.' },
    { tipo: 'alimenta', desde: 'un-operador', hacia: 'otro-operador', explicacion: 'Le da el mismo flujo.' },
    {
      tipo: 'alimenta',
      desde: 'segunda',
      hacia: 'otro-operador',
      explicacion: 'Es lo que se escribe después.',
    },
    { tipo: 'precede', desde: 'primera', hacia: 'segunda', explicacion: 'Desde C++17, siempre.' },
  ],
  recorridos: [
    {
      id: 'en-orden',
      titulo: 'Lo que pasa, desde C++17',
      pasos: [
        { pieza: 'flujo', texto: 'Se empieza por la izquierda.' },
        { pieza: 'primera', texto: '`siguiente()` da un 1.' },
        { pieza: 'un-operador', texto: 'Se escribe el 1.' },
        { pieza: 'segunda', texto: '`siguiente()` da un 2.' },
        { pieza: 'otro-operador', texto: 'Se escribe el 2.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§7.6.7 y §12.2.2.3' }],
};

export default diseccion;
