import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `template <typename T>
std::enable_if_t<std::is_arithmetic_v<T>, T> doble(T x) { return x * 2; }
`;

const diseccion: Diseccion = {
  id: 'dis-enable-if',
  titulo: 'Una función que a veces no existe',
  pregunta: '¿Qué parte de esta línea es el tipo que devuelve?',
  gramatica: 'cpp',
  texto,
  seLee: 'Doble recibe un T y devuelve un T. Solo existe cuando T es un número.',
  tramos: {
    hueco: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 21 }],
    devuelve: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 45 }],
    'devuelve/condicion': [{ linea: 2, columna: 18, lineaFinal: 2, columnaFinal: 41 }],
    'devuelve/tipo': [{ linea: 2, columna: 43, lineaFinal: 2, columnaFinal: 44 }],
    funcion: [{ linea: 2, columna: 46, lineaFinal: 2, columnaFinal: 56 }],
  },
  piezas: [
    {
      id: 'hueco',
      padre: null,
      nombre: '`typename T`',
      categoria: 'norma',
      queEs: 'El hueco.',
      porQue: 'Se deduce del argumento, como siempre.',
      sinElla: 'No habría tipo por el que preguntar.',
      termino: 'parametro-de-plantilla',
    },
    {
      id: 'devuelve',
      padre: null,
      nombre: '`std::enable_if_t<…>`',
      categoria: 'norma',
      queEs: 'El tipo que devuelve, si la condición es cierta. Si es falsa, nada.',
      porQue:
        'Está en la declaración, y ahí un tipo que no existe retira la función en lugar de dar un error.',
      sinElla: 'Con `T` a secas, `doble` aceptaría cualquier cosa.',
      termino: 'sfinae',
      cita: { recurso: N4950, lugar: '§13.10.3.1, párr. 8' },
    },
    {
      id: 'devuelve/condicion',
      padre: 'devuelve',
      nombre: '`std::is_arithmetic_v<T>`',
      categoria: 'norma',
      queEs: 'La condición.',
      porQue: 'Es la única parte que hay que leer para saber cuándo existe la función.',
      sinElla: 'Existiría siempre.',
      termino: 'rasgo-de-tipo',
    },
    {
      id: 'devuelve/tipo',
      padre: 'devuelve',
      nombre: 'La `T` del final',
      categoria: 'norma',
      queEs: 'El tipo que devuelve de verdad.',
      porQue: 'Si se quita, `enable_if_t` da `void`.',
      sinElla: 'La función no devolvería nada, y el `return` no compilaría.',
      cita: { recurso: N4950, lugar: '§21.3.8.7' },
    },
    {
      id: 'funcion',
      padre: null,
      nombre: '`doble(T x)`',
      categoria: 'norma',
      queEs: 'El nombre y su parámetro.',
      porQue: 'Quien llama escribe `doble(7)` y no ve nada de lo anterior.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'hueco',
      hacia: 'devuelve/condicion',
      explicacion: 'Es el tipo por el que se pregunta.',
    },
    {
      tipo: 'controla',
      desde: 'devuelve/condicion',
      hacia: 'devuelve',
      explicacion: 'Dice si hay tipo o no.',
    },
    {
      tipo: 'alimenta',
      desde: 'devuelve/tipo',
      hacia: 'devuelve',
      explicacion: 'Es lo que da cuando lo hay.',
    },
    { tipo: 'controla', desde: 'devuelve', hacia: 'funcion', explicacion: 'Si no hay tipo, no hay función.' },
  ],
  recorridos: [
    {
      id: 'con-un-siete',
      titulo: '`doble(7)`',
      pasos: [
        { pieza: 'hueco', texto: '`T` es `int`.' },
        { pieza: 'devuelve/condicion', texto: 'Un `int` es un número.' },
        { pieza: 'devuelve/tipo', texto: 'Así que da `int`.' },
        { pieza: 'funcion', texto: 'Y la función es `int doble(int)`.' },
      ],
    },
    {
      id: 'con-un-texto',
      titulo: '`doble(std::string("ja"))`',
      pasos: [
        { pieza: 'hueco', texto: '`T` es `std::string`.' },
        { pieza: 'devuelve/condicion', texto: 'No es un número.' },
        { pieza: 'devuelve', texto: 'No hay ningún tipo.' },
        { pieza: 'funcion', texto: 'Esta plantilla se retira, y se miran las demás.' },
      ],
    },
  ],
  fuentes: [
    { recurso: N4950, lugar: '§13.10.3.1, párr. 8' },
    { recurso: N4950, lugar: '§21.3.8.7' },
  ],
};

export default diseccion;
