import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `Particula* p = new (sitio) Particula(1, 2);
`;

const diseccion: Diseccion = {
  id: 'dis-placement-new',
  titulo: 'Un `new` que no pide memoria',
  pregunta: '¿Qué hace cada trozo de este `new`, y qué ha dejado de hacer?',
  gramatica: 'cpp',
  texto,
  seLee:
    'p es un puntero a Particula, y vale lo que da construir, en la dirección que hay en sitio, una partícula con un uno y un dos.',
  tramos: {
    puntero: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 13 }],
    expresion: [{ linea: 1, columna: 16, lineaFinal: 1, columnaFinal: 43 }],
    'expresion/new': [{ linea: 1, columna: 16, lineaFinal: 1, columnaFinal: 19 }],
    'expresion/lugar': [{ linea: 1, columna: 20, lineaFinal: 1, columnaFinal: 27 }],
    'expresion/lugar/direccion': [{ linea: 1, columna: 21, lineaFinal: 1, columnaFinal: 26 }],
    'expresion/tipo': [{ linea: 1, columna: 28, lineaFinal: 1, columnaFinal: 37 }],
    'expresion/argumentos': [{ linea: 1, columna: 37, lineaFinal: 1, columnaFinal: 43 }],
  },
  piezas: [
    {
      id: 'puntero',
      padre: null,
      nombre: '`Particula* p`',
      categoria: 'norma',
      queEs: 'Un puntero al objeto recién construido.',
      porQue:
        'Lleva la misma dirección que `sitio`, y con él se puede llegar a la partícula. `sitio` es un `void*` y no deja.',
      detalle: [
        'Conviene guardarlo. Quien solo conserva la dirección de los bytes puede necesitar después `std::launder`.',
      ],
    },
    {
      id: 'expresion',
      padre: null,
      nombre: 'La expresión entera',
      ingles: 'placement new-expression',
      categoria: 'norma',
      queEs: 'Construye un objeto y da un puntero a él.',
      porQue: 'Es la segunda de las dos cosas que hace un `new` corriente, sola.',
      termino: 'new-de-colocacion',
      cita: { recurso: CPP23, lugar: '§7.6.2.8, párr. 18' },
    },
    {
      id: 'expresion/new',
      padre: 'expresion',
      nombre: '`new`',
      categoria: 'norma',
      queEs: 'La misma palabra de siempre, con los mismos pasos.',
      porQue:
        'También llama a una función `operator new`. La que encaja con estos paréntesis recibe la dirección y la devuelve tal cual.',
      sinElla: '`Particula(1, 2)` a secas crearía un objeto temporal que muere en el punto y coma.',
      detalle: [
        'Esa versión de `operator new` está en la cabecera `<new>`, y no se puede sustituir por otra.',
      ],
      cita: { recurso: CPP23, lugar: '§17.6.3.4' },
    },
    {
      id: 'expresion/lugar',
      padre: 'expresion',
      nombre: '`(sitio)`',
      ingles: 'new-placement',
      categoria: 'norma',
      queEs: 'Los argumentos para la función que da la memoria. Aquí hay uno, la dirección.',
      porQue: 'Con ellos se elige otra función. `new (std::nothrow) T` usa el mismo hueco para otra cosa.',
      sinElla: 'Sería un `new` corriente. Pediría sus propios bytes y `sitio` se quedaría sin usar.',
    },
    {
      id: 'expresion/lugar/direccion',
      padre: 'expresion/lugar',
      nombre: '`sitio`',
      categoria: 'norma',
      queEs: 'La dirección del primer byte donde se va a construir.',
      porQue: 'La memoria la pone quien escribe el programa.',
      sinElla: 'No se sabría dónde construir.',
      detalle: [
        'Tienen que caber los bytes del tipo, y la dirección tiene que ser múltiplo de su alineación. Nadie lo comprueba.',
        'Si ahí había otro objeto, su vida acaba en este momento sin que se llame a su destructor.',
      ],
    },
    {
      id: 'expresion/tipo',
      padre: 'expresion',
      nombre: '`Particula`',
      categoria: 'norma',
      queEs: 'El tipo de lo que se construye.',
      porQue: 'De él salen el constructor y cuántos bytes se van a ocupar.',
      sinElla: 'No habría nada que construir.',
    },
    {
      id: 'expresion/argumentos',
      padre: 'expresion',
      nombre: '`(1, 2)`',
      categoria: 'norma',
      queEs: 'Lo que recibe el constructor.',
      porQue: 'Estos son los segundos paréntesis, y hablan del objeto. Los primeros hablan del sitio.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'expresion/lugar/direccion',
      hacia: 'expresion/new',
      explicacion: 'La función recibe esta dirección y la da por respuesta sin tocarla.',
    },
    {
      tipo: 'alimenta',
      desde: 'expresion/argumentos',
      hacia: 'expresion/tipo',
      explicacion: 'Con un 1 y un 2 se elige el constructor de dos enteros.',
    },
    {
      tipo: 'necesita',
      desde: 'expresion/argumentos',
      hacia: 'expresion/tipo',
      explicacion: 'Son para el constructor de ese tipo.',
    },
    {
      tipo: 'necesita',
      desde: 'puntero',
      hacia: 'expresion/new',
      explicacion: 'Es lo que da la expresión cuando el constructor termina.',
    },
    {
      tipo: 'necesita',
      desde: 'expresion/lugar',
      hacia: 'expresion/lugar/direccion',
      explicacion: 'Unos paréntesis vacíos ahí no son C++.',
    },
  ],
  recorridos: [
    {
      id: 'en-orden',
      titulo: 'Lo que ocurre, paso a paso',
      pasos: [
        {
          pieza: 'expresion/lugar/direccion',
          texto: 'Hay ocho bytes en una dirección, y todavía no son nada.',
        },
        { pieza: 'expresion/new', texto: 'La función que da la memoria devuelve esa misma dirección.' },
        { pieza: 'expresion/argumentos', texto: 'El 1 y el 2 van al constructor.' },
        {
          pieza: 'expresion/tipo',
          texto: 'El constructor de `Particula` trabaja sobre esos bytes. Al terminar hay una partícula.',
        },
        { pieza: 'puntero', texto: '`p` recibe la dirección, ahora como `Particula*`.' },
      ],
    },
    {
      id: 'lo-que-falta',
      titulo: 'Lo que queda por hacer después',
      pasos: [
        {
          pieza: 'puntero',
          texto: 'Al acabar hay que llamar a `p->~Particula()`. El compilador no lo hará.',
        },
        {
          pieza: 'expresion/lugar',
          texto:
            'Los bytes los libera quien los pidió, como los pidió. Un `delete p` aquí es comportamiento indefinido.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§7.6.2.8 y §17.6.3.4' }],
};

export default diseccion;
