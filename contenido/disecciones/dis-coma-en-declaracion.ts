import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `int* primera, ultima;
`;

const diseccion: Diseccion = {
  id: 'dis-coma-en-declaracion',
  titulo: 'Un asterisco y dos nombres',
  pregunta: '¿Por qué solo uno es un puntero?',
  gramatica: 'cpp',
  texto,
  seLee: 'Primera es un puntero a int. Ultima es un int.',
  tramos: {
    base: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 4 }],
    uno: [{ linea: 1, columna: 4, lineaFinal: 1, columnaFinal: 13 }],
    'uno/asterisco': [{ linea: 1, columna: 4, lineaFinal: 1, columnaFinal: 5 }],
    'uno/nombre': [{ linea: 1, columna: 6, lineaFinal: 1, columnaFinal: 13 }],
    coma: [{ linea: 1, columna: 13, lineaFinal: 1, columnaFinal: 14 }],
    dos: [{ linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 21 }],
  },
  piezas: [
    {
      id: 'base',
      padre: null,
      nombre: 'El tipo del principio',
      categoria: 'norma',
      queEs: 'De aquí parten los dos nombres.',
      porQue: 'Se escribe una vez y vale para toda la línea.',
      sinElla: 'No habría de qué partir. En C++, `* primera;` a secas usa un nombre que no existe.',
      termino: 'especificador-de-declaracion',
      cita: { recurso: N4950, lugar: '§9.3.1, párr. 2' },
    },
    {
      id: 'uno',
      padre: null,
      nombre: 'El primer declarador',
      categoria: 'norma',
      queEs: 'Añade «puntero a» al `int`, solo para `primera`.',
      porQue: 'Cada declarador se analiza como si estuviera solo en su línea.',
      termino: 'declarador',
      cita: { recurso: N4950, lugar: '§9.3.1, párr. 3' },
    },
    {
      id: 'uno/asterisco',
      padre: 'uno',
      nombre: 'El asterisco',
      categoria: 'norma',
      queEs: 'Va con `primera`, aunque esté pegado a `int`.',
      porQue: 'Los espacios desaparecen antes de que nadie mire la gramática.',
      sinElla: '`primera` sería un `int`, como la otra.',
      cita: { recurso: N4950, lugar: '§9.3.4.2, párr. 1' },
    },
    {
      id: 'uno/nombre',
      padre: 'uno',
      nombre: '`primera`',
      categoria: 'norma',
      queEs: 'El primer nombre. Es un `int*`.',
      porQue: 'Todo declarador tiene un nombre y solo uno.',
      cita: { recurso: N4950, lugar: '§9.3.4.1, párr. 1' },
    },
    {
      id: 'coma',
      padre: null,
      nombre: 'La coma',
      categoria: 'norma',
      queEs: 'Acaba un declarador y empieza otro.',
      porQue: 'Después de ella se vuelve a partir del `int` limpio, sin el asterisco.',
      cita: { recurso: N4950, lugar: '§9.3.1, párr. 1' },
    },
    {
      id: 'dos',
      padre: null,
      nombre: 'El segundo declarador',
      categoria: 'norma',
      queEs: 'Un nombre y nada más. Es un `int`.',
      porQue: 'Para que también fuera un puntero tendría que llevar su propio asterisco, `*ultima`.',
      termino: 'declarador',
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'base', hacia: 'uno', explicacion: 'Le da el `int`.' },
    { tipo: 'alimenta', desde: 'base', hacia: 'dos', explicacion: 'Y a este, el mismo `int`.' },
    { tipo: 'controla', desde: 'uno/asterisco', hacia: 'uno/nombre', explicacion: 'Lo hace puntero.' },
    { tipo: 'compite', desde: 'uno/asterisco', hacia: 'dos', explicacion: 'No llega hasta aquí.' },
    { tipo: 'precede', desde: 'coma', hacia: 'dos', explicacion: 'Lo que hay delante ya no cuenta.' },
  ],
  recorridos: [
    {
      id: 'partida',
      titulo: 'La línea, partida en dos',
      pasos: [
        { pieza: 'base', texto: 'Los dos nombres parten de `int`.' },
        { pieza: 'uno', texto: 'La primera mitad es `int *primera;`.' },
        { pieza: 'coma', texto: 'Aquí se vuelve a empezar.' },
        { pieza: 'dos', texto: 'La segunda mitad es `int ultima;`.' },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§9.3.1 y §9.3.4.2' }],
};

export default diseccion;
