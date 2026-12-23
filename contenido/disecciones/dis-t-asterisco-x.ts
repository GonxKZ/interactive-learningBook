import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `using T = int;
T * x;
`;

const diseccion: Diseccion = {
  id: 'dis-t-asterisco-x',
  titulo: 'Cinco caracteres con dos lecturas',
  pregunta: '¿Qué hace el asterisco de la segunda línea?',
  gramatica: 'cpp',
  texto,
  seLee: 'T es otro nombre de int. Declara x, que es un puntero a un T, o sea, a un int.',
  tramos: {
    alias: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 15 }],
    'alias/nombre': [{ linea: 1, columna: 7, lineaFinal: 1, columnaFinal: 8 }],
    tipo: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 2 }],
    asterisco: [{ linea: 2, columna: 3, lineaFinal: 2, columnaFinal: 4 }],
    nombre: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 6 }],
    fin: [{ linea: 2, columna: 6, lineaFinal: 2, columnaFinal: 7 }],
  },
  piezas: [
    {
      id: 'alias',
      padre: null,
      nombre: 'La línea de antes',
      categoria: 'norma',
      queEs: 'Declara que `T` es otro nombre de `int`.',
      porQue: 'Es lo que el compilador recuerda cuando llega a la siguiente.',
      sinElla: 'No se sabría qué es `T`, y la segunda línea no compilaría.',
      detalle: ['Con `int T = 2, x = 3;` en su lugar, la segunda línea sería una multiplicación.'],
      cita: { recurso: N4950, lugar: '§9.2.4, párr. 2' },
    },
    {
      id: 'alias/nombre',
      padre: 'alias',
      nombre: 'El nombre `T`',
      categoria: 'norma',
      queEs: 'El nombre que se declara. Desde aquí nombra un tipo.',
      porQue:
        'En la gramática de la norma, un nombre así pasa a ser una palabra que solo vale en este programa.',
      sinElla: 'No habría nada que buscar al llegar a la línea siguiente.',
      cita: { recurso: N4950, lugar: '§A.2, párr. 1' },
    },
    {
      id: 'tipo',
      padre: null,
      nombre: 'La `T` que se usa',
      categoria: 'norma',
      queEs: 'El tipo de lo que hay al otro lado del puntero.',
      porQue: 'El compilador busca `T`, encuentra el alias y sabe que empieza una declaración.',
      sinElla: '`* x;` iría a lo que señala `x`, y aquí no hay ninguna `x` todavía.',
      detalle: ['Si `T` fuera una variable, sería el primer número de una multiplicación.'],
      cita: { recurso: N4950, lugar: '§8.9, párr. 3' },
    },
    {
      id: 'asterisco',
      padre: null,
      nombre: 'El `*`',
      categoria: 'norma',
      queEs: 'Dice que lo que se declara es un puntero.',
      porQue: 'Detrás de un tipo no puede haber una cuenta.',
      sinElla: '`T x;` declararía un `int` corriente.',
      detalle: [
        'Los espacios no cuentan. `T* x`, `T *x` y `T*x` son la misma línea.',
        'Si `T` fuera una variable, multiplicaría.',
      ],
      termino: 'puntero',
      capitulo: 'declaradores',
      cita: { recurso: N4950, lugar: '§9.3.4.2' },
    },
    {
      id: 'nombre',
      padre: null,
      nombre: 'La `x`',
      categoria: 'norma',
      queEs: 'El nombre nuevo, el del puntero.',
      porQue: 'En una declaración, el nombre se presenta aquí por primera vez.',
      sinElla: '`T *;` no declara nada, y no compila.',
      detalle: ['Si `T` fuera una variable, `x` tendría que existir ya.'],
      termino: 'variable',
    },
    {
      id: 'fin',
      padre: null,
      nombre: 'El punto y coma',
      categoria: 'norma',
      queEs: 'Acaba la declaración.',
      porQue: 'Como no se le ha dado valor, dentro de una función el puntero empieza con uno cualquiera.',
      capitulo: 'inicializacion',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'alias/nombre',
      hacia: 'tipo',
      explicacion: 'Al buscar esta `T` se encuentra aquella.',
    },
    {
      tipo: 'controla',
      desde: 'tipo',
      hacia: 'asterisco',
      explicacion: 'Que sea un tipo hace que el asterisco declare.',
    },
    { tipo: 'controla', desde: 'asterisco', hacia: 'nombre', explicacion: 'Hace que `x` sea un puntero.' },
    { tipo: 'precede', desde: 'nombre', hacia: 'fin', explicacion: 'Con el nombre ya está todo dicho.' },
  ],
  recorridos: [
    {
      id: 'como-lo-lee',
      titulo: 'Cómo lo lee el compilador',
      pasos: [
        { pieza: 'alias', texto: 'Lee la primera línea y apunta que `T` es un tipo.' },
        { pieza: 'tipo', texto: 'Llega a otra `T` y la busca. Es un tipo, así que empieza una declaración.' },
        { pieza: 'asterisco', texto: 'Entonces el asterisco es de puntero.' },
        { pieza: 'nombre', texto: 'Y `x` es el nombre nuevo.' },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§8.9 y §9.3.4.2' }],
};

export default diseccion;
