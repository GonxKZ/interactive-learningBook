import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `using Puntero = int*;
const Puntero p1 = &uno;
`;

const diseccion: Diseccion = {
  id: 'dis-alias-const',
  titulo: 'Un const delante de un alias',
  pregunta: '¿Qué es constante, el puntero o el entero?',
  gramatica: 'cpp',
  texto,
  seLee: 'P1 es un puntero constante a int.',
  tramos: {
    alias: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 22 }],
    const: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 6 }],
    uso: [{ linea: 2, columna: 7, lineaFinal: 2, columnaFinal: 14 }],
    nombre: [{ linea: 2, columna: 15, lineaFinal: 2, columnaFinal: 17 }],
    valor: [{ linea: 2, columna: 20, lineaFinal: 2, columnaFinal: 24 }],
  },
  piezas: [
    {
      id: 'alias',
      padre: null,
      nombre: 'El alias',
      categoria: 'norma',
      queEs: '`Puntero` es otro nombre del tipo `int*`, con su asterisco.',
      porQue: 'Quien escribe `Puntero` ya no ve el asterisco, y el compilador tampoco lo pega como texto.',
      sinElla: '`Puntero` no querría decir nada.',
      cita: { recurso: N4950, lugar: '§9.2.4, párr. 1' },
    },
    {
      id: 'const',
      padre: null,
      nombre: 'El `const`',
      categoria: 'norma',
      queEs: 'Hace constante lo que nombra `Puntero`, que es el puntero.',
      porQue: 'Es un especificador, y califica a todo el tipo base, que aquí es `int*`.',
      sinElla: '`p1` podría señalar a otro sitio.',
      termino: 'calificador-cv',
      cita: { recurso: N4950, lugar: '§9.2.9.2, párr. 1' },
    },
    {
      id: 'uso',
      padre: null,
      nombre: '`Puntero`, usado',
      categoria: 'norma',
      queEs: 'El tipo base de esta línea.',
      porQue: 'Con una macro que valiera `int*`, aquí se leería `const int*`, y el constante sería el `int`.',
      sinElla: 'El `const` no tendría a quién calificar.',
      termino: 'especificador-de-declaracion',
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`p1`',
      categoria: 'norma',
      queEs: 'De tipo `int* const`. `*p1 = 5` compila y `p1 = &otro` no.',
      porQue: 'El declarador es el nombre solo. No añade nada.',
      termino: 'declarador',
    },
    {
      id: 'valor',
      padre: null,
      nombre: '`&uno`',
      categoria: 'norma',
      queEs: 'Adónde señala, y ya para siempre.',
      porQue: 'Un puntero constante hay que inicializarlo aquí. Después no se puede.',
      sinElla: 'No compila. Un objeto constante sin valor inicial se quedaría así para siempre.',
    },
  ],
  relaciones: [
    { tipo: 'controla', desde: 'alias', hacia: 'uso', explicacion: 'Dice qué tipo es.' },
    { tipo: 'protege', desde: 'const', hacia: 'uso', explicacion: 'Cierra ese tipo, que es un puntero.' },
    { tipo: 'describe', desde: 'uso', hacia: 'nombre', explicacion: 'Con el `const`, es el tipo de `p1`.' },
    {
      tipo: 'necesita',
      desde: 'nombre',
      hacia: 'valor',
      explicacion: 'Nació constante, así que tiene que nacer con valor.',
    },
  ],
  recorridos: [
    {
      id: 'como-se-lee',
      titulo: 'Como lo lee el compilador',
      pasos: [
        { pieza: 'alias', texto: '`Puntero` es un tipo, un puntero a `int`.' },
        { pieza: 'uso', texto: 'El tipo base es ese puntero.' },
        { pieza: 'const', texto: 'Se hace constante el puntero.' },
        { pieza: 'nombre', texto: 'Y `p1` es de ese tipo, `int* const`.' },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§9.2.4 y §9.2.9.2' }],
};

export default diseccion;
