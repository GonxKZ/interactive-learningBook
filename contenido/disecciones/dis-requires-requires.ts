import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `template <typename T>
    requires requires(T a) { a + a; }
void doblar(T a) { std::println("{}", a + a); }
`;

const diseccion: Diseccion = {
  id: 'dis-requires-requires',
  titulo: 'La misma palabra, dos veces',
  pregunta: '¿Cuál de los dos es el que pone la condición?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Doblar recibe un T y no devuelve nada. Solo existe si, con un objeto a de tipo T, se puede escribir a más a.',
  tramos: {
    hueco: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 21 }],
    clausula: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 13 }],
    expresion: [{ linea: 2, columna: 14, lineaFinal: 2, columnaFinal: 38 }],
    'expresion/objeto': [{ linea: 2, columna: 22, lineaFinal: 2, columnaFinal: 27 }],
    'expresion/suma': [{ linea: 2, columna: 30, lineaFinal: 2, columnaFinal: 36 }],
    funcion: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 17 }],
  },
  piezas: [
    {
      id: 'hueco',
      padre: null,
      nombre: '`typename T`',
      categoria: 'norma',
      queEs: 'El tipo que se deduce en la llamada.',
      porQue: 'Con `doblar(21)`, es `int`.',
      termino: 'parametro-de-plantilla',
    },
    {
      id: 'clausula',
      padre: null,
      nombre: 'El primer `requires`',
      categoria: 'norma',
      queEs: 'El que pone la condición a la plantilla.',
      porQue: 'Detrás espera algo que valga `true` o `false`. Si es `false`, la función no se presenta.',
      sinElla: 'Una condición suelta no se puede poner ahí.',
      termino: 'clausula-requires',
      cita: { recurso: N4950, lugar: '§13.5.3, párr. 1' },
    },
    {
      id: 'expresion',
      padre: null,
      nombre: 'El segundo `requires`',
      categoria: 'norma',
      queEs: 'El que hace una pregunta, con todo lo que hay entre sus llaves.',
      porQue: 'Da el `true` o el `false` que estaba esperando el primero.',
      sinElla: '`requires (T a) { a + a; }` no se entendería.',
      termino: 'expresion-requires',
      cita: { recurso: N4950, lugar: '§7.5.7.1, párr. 3' },
    },
    {
      id: 'expresion/objeto',
      padre: 'expresion',
      nombre: '`(T a)`',
      categoria: 'norma',
      queEs: 'Un objeto imaginario.',
      porQue:
        'No tiene nada que ver con el parámetro de la función, aunque se llamen igual. Este no se construye.',
      cita: { recurso: N4950, lugar: '§7.5.7.1, párr. 4' },
    },
    {
      id: 'expresion/suma',
      padre: 'expresion',
      nombre: '`a + a;`',
      categoria: 'norma',
      queEs: 'Lo que se tiene que poder escribir.',
      porQue: 'No dice de qué tipo ha de ser el resultado, así que un `short` también vale.',
      cita: { recurso: N4950, lugar: '§7.5.7.2, párr. 1' },
    },
    {
      id: 'funcion',
      padre: null,
      nombre: '`void doblar(T a)`',
      categoria: 'norma',
      queEs: 'La función.',
      porQue: 'Quien llama no ve nada de lo de arriba, salvo que se equivoque.',
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'hueco', hacia: 'expresion/objeto', explicacion: 'Es de ese tipo.' },
    {
      tipo: 'alimenta',
      desde: 'expresion/objeto',
      hacia: 'expresion/suma',
      explicacion: 'Se suma consigo mismo.',
    },
    {
      tipo: 'controla',
      desde: 'expresion/suma',
      hacia: 'expresion',
      explicacion: 'Dice si la respuesta es que sí.',
    },
    { tipo: 'alimenta', desde: 'expresion', hacia: 'clausula', explicacion: 'Le da el `bool` que espera.' },
    { tipo: 'controla', desde: 'clausula', hacia: 'funcion', explicacion: 'Dice si existe o no.' },
  ],
  recorridos: [
    {
      id: 'con-un-numero',
      titulo: '`doblar(21)`',
      pasos: [
        { pieza: 'hueco', texto: '`T` es `int`.' },
        { pieza: 'expresion/objeto', texto: 'Se supone que hay un `int`.' },
        { pieza: 'expresion/suma', texto: 'Se puede sumar.' },
        { pieza: 'expresion', texto: 'La respuesta es `true`.' },
        { pieza: 'clausula', texto: 'La condición se cumple.' },
        { pieza: 'funcion', texto: 'Se usa esta.' },
      ],
    },
    {
      id: 'con-un-puntero',
      titulo: '`doblar(&n)`',
      pasos: [
        { pieza: 'hueco', texto: '`T` es `int*`.' },
        { pieza: 'expresion/suma', texto: 'Dos punteros no se suman.' },
        { pieza: 'expresion', texto: 'La respuesta es `false`.' },
        { pieza: 'clausula', texto: 'La condición no se cumple, y esta plantilla se retira.' },
      ],
    },
  ],
  fuentes: [
    { recurso: N4950, lugar: '§7.5.7.1, párr. 3' },
    { recurso: N4950, lugar: '§13.5.3' },
  ],
};

export default diseccion;
