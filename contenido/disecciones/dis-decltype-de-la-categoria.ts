import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });

const texto = `int&& r = 42;
static_assert(std::is_same_v<decltype((r)), int&>);
`;

const diseccion: Diseccion = {
  id: 'dis-decltype-de-la-categoria',
  titulo: 'Preguntar una categoría con `decltype`',
  pregunta: '¿Qué hace el segundo par de paréntesis de `decltype((r))`?',
  gramatica: 'cpp',
  texto,
  seLee: 'Comprueba al compilar que la expresión `r` es un lvalue de tipo `int`.',
  tramos: {
    variable: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 14 }],
    'variable/tipo': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 6 }],
    'variable/nombre': [{ linea: 1, columna: 7, lineaFinal: 1, columnaFinal: 8 }],
    afirmar: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 52 }],
    'afirmar/iguales': [{ linea: 2, columna: 15, lineaFinal: 2, columnaFinal: 50 }],
    'afirmar/decltype': [{ linea: 2, columna: 30, lineaFinal: 2, columnaFinal: 43 }],
    'afirmar/parentesis': [{ linea: 2, columna: 39, lineaFinal: 2, columnaFinal: 42 }],
    'afirmar/respuesta': [{ linea: 2, columna: 45, lineaFinal: 2, columnaFinal: 49 }],
  },
  piezas: [
    {
      id: 'variable',
      padre: null,
      nombre: 'La variable',
      categoria: 'norma',
      queEs: 'Una referencia ligada a un `int` recién creado, que vale 42.',
      porQue: 'Es la variable por la que se va a preguntar.',
    },
    {
      id: 'variable/tipo',
      padre: 'variable',
      nombre: '`int&&`',
      categoria: 'norma',
      queEs: 'El tipo con que se declara.',
      porQue: 'Es lo que contestaría `decltype(r)`, con un solo par de paréntesis.',
      cita: cpp23('§9.2.9.5, párr. 1.3'),
    },
    {
      id: 'variable/nombre',
      padre: 'variable',
      nombre: 'El nombre',
      categoria: 'norma',
      queEs: 'Lo que se va a escribir en la expresión.',
      porQue: 'Por tener nombre se puede volver a usar, y por eso da un lvalue.',
    },
    {
      id: 'afirmar',
      padre: null,
      nombre: '`static_assert`',
      categoria: 'norma',
      queEs: 'Una condición que se comprueba al compilar.',
      porQue: 'Si es falsa, el programa no compila. No queda nada de ella en el ejecutable.',
    },
    {
      id: 'afirmar/iguales',
      padre: 'afirmar',
      nombre: '`std::is_same_v`',
      categoria: 'norma',
      queEs: 'Verdad si los dos tipos son el mismo.',
      porQue: 'Distingue `int`, `int&` y `int&&`, que es justo lo que hay que distinguir.',
    },
    {
      id: 'afirmar/decltype',
      padre: 'afirmar/iguales',
      nombre: '`decltype`',
      categoria: 'norma',
      queEs: 'El tipo de lo que lleva entre paréntesis, que no se ejecuta.',
      porQue:
        'Con una expresión que no sea un nombre suelto, añade `&` si es un lvalue, `&&` si es un xvalue y nada si es un prvalue.',
      cita: cpp23('§9.2.9.5, párr. 1'),
    },
    {
      id: 'afirmar/parentesis',
      padre: 'afirmar/decltype',
      nombre: 'Los otros paréntesis',
      categoria: 'norma',
      queEs: 'Convierten el nombre en una expresión entre paréntesis.',
      porQue: 'La regla del nombre suelto deja de valer, y `decltype` contesta con la categoría.',
      sinElla: 'La respuesta sería `int&&`, el tipo con que se declaró `r`, y la condición sería falsa.',
    },
    {
      id: 'afirmar/respuesta',
      padre: 'afirmar/iguales',
      nombre: '`int&`',
      categoria: 'norma',
      queEs: 'Lo que se espera. Un `&` quiere decir lvalue.',
      porQue: 'La expresión `r` es de tipo `int`, y el `&` lo pone `decltype` para decir la categoría.',
      termino: 'lvalue',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'variable/nombre',
      hacia: 'afirmar/parentesis',
      explicacion: 'Es la expresión por la que se pregunta.',
    },
    {
      tipo: 'compite',
      desde: 'variable/tipo',
      hacia: 'afirmar/respuesta',
      explicacion: 'Uno es el tipo declarado y el otro sale de la categoría. No coinciden.',
    },
    {
      tipo: 'necesita',
      desde: 'afirmar/decltype',
      hacia: 'afirmar/parentesis',
      explicacion: 'Sin ellos contesta otra cosa.',
    },
    {
      tipo: 'alimenta',
      desde: 'afirmar/decltype',
      hacia: 'afirmar/iguales',
      explicacion: 'Es el primero de los dos tipos.',
    },
    {
      tipo: 'alimenta',
      desde: 'afirmar/iguales',
      hacia: 'afirmar',
      explicacion: 'Su verdadero o falso decide si el programa compila.',
    },
    {
      tipo: 'precede',
      desde: 'variable',
      hacia: 'afirmar',
      explicacion: 'Hay que haberla declarado para poder preguntar.',
    },
  ],
  recorridos: [
    {
      id: 'preguntar',
      titulo: 'De la expresión a la respuesta',
      pasos: [
        { pieza: 'variable/tipo', texto: '`r` se declara como `int&&`.' },
        { pieza: 'afirmar/parentesis', texto: 'Se pregunta por la expresión `(r)`, y no por la variable.' },
        { pieza: 'afirmar/decltype', texto: 'Es un lvalue de tipo `int`, y la respuesta es `int&`.' },
        { pieza: 'afirmar/iguales', texto: 'Se compara con lo que esperábamos.' },
        { pieza: 'afirmar', texto: 'Es verdad, y el programa compila.' },
      ],
    },
  ],
  fuentes: [cpp23('§9.2.9.5')],
};

export default diseccion;
