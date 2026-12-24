import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';

const texto = `int numero = 10;
static_assert(std::same_as<decltype(numero), int>);
static_assert(std::same_as<decltype((numero)), int&>);
static_assert(std::same_as<decltype(std::move(numero)), int&&>);
`;

const diseccion: Diseccion = {
  id: 'dis-static-assert-de-categoria',
  titulo: 'El mismo nombre y tres tipos',
  pregunta: '¿Por qué `decltype` contesta tres cosas del mismo `numero`?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Un entero, y tres preguntas. Con qué tipo se declaró, qué es la expresión y en qué la convierte `std::move`.',
  tramos: {
    variable: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 17 }],
    comprobacion: [
      { linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 15 },
      { linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 15 },
      { linea: 4, columna: 1, lineaFinal: 4, columnaFinal: 15 },
    ],
    comparacion: [
      { linea: 2, columna: 15, lineaFinal: 2, columnaFinal: 28 },
      { linea: 3, columna: 15, lineaFinal: 3, columnaFinal: 28 },
      { linea: 4, columna: 15, lineaFinal: 4, columnaFinal: 28 },
    ],
    declarado: [
      { linea: 2, columna: 28, lineaFinal: 2, columnaFinal: 44 },
      { linea: 2, columna: 45, lineaFinal: 2, columnaFinal: 49 },
    ],
    expresion: [
      { linea: 3, columna: 28, lineaFinal: 3, columnaFinal: 46 },
      { linea: 3, columna: 48, lineaFinal: 3, columnaFinal: 52 },
    ],
    movido: [
      { linea: 4, columna: 28, lineaFinal: 4, columnaFinal: 55 },
      { linea: 4, columna: 57, lineaFinal: 4, columnaFinal: 62 },
    ],
  },
  piezas: [
    {
      id: 'variable',
      padre: null,
      nombre: '`int numero`',
      categoria: 'norma',
      queEs: 'La variable.',
      porQue: 'Es la misma en las tres.',
      sinElla: 'No habría a quién preguntar.',
    },
    {
      id: 'comprobacion',
      padre: null,
      nombre: '`static_assert`',
      categoria: 'norma',
      queEs: 'Detiene la compilación si lo de dentro es falso.',
      porQue: 'Al ejecutar no queda nada de ella.',
      sinElla: 'La hipótesis se quedaría en un comentario.',
      cita: { recurso: NORMA, lugar: '§9.1, párr. 10' },
    },
    {
      id: 'comparacion',
      padre: null,
      nombre: '`std::same_as`',
      categoria: 'norma',
      queEs: 'Dice si dos tipos son exactamente el mismo.',
      porQue: '`int` e `int&` no lo son.',
      sinElla: 'Un `const` o un `&` de más pasaría sin verse.',
      cita: { recurso: NORMA, lugar: '§18.4.2' },
    },
    {
      id: 'declarado',
      padre: null,
      nombre: 'El tipo declarado',
      categoria: 'norma',
      queEs: '`decltype` de un nombre solo, y da `int`.',
      porQue: 'Mira la declaración de la línea 1.',
      sinElla: 'Habría que buscarla a mano.',
      cita: { recurso: NORMA, lugar: '§9.2.9.5, párr. 1' },
    },
    {
      id: 'expresion',
      padre: null,
      nombre: 'La expresión',
      categoria: 'norma',
      queEs: 'Con otro par de paréntesis, y da `int&`.',
      porQue: 'Los paréntesis hacen que se mire como expresión, y como es un lvalue, sale una referencia.',
      sinElla: 'Se quedaría sin preguntar qué recibe una función a la que se le pase.',
      termino: 'lvalue',
      cita: { recurso: NORMA, lugar: '§9.2.9.5, párr. 1' },
    },
    {
      id: 'movido',
      padre: null,
      nombre: 'Con `std::move`',
      categoria: 'norma',
      queEs: 'Da `int&&`.',
      porQue: 'Es un xvalue, algo que sigue en su sitio y que se puede vaciar.',
      sinElla: 'No se vería que `std::move` solo cambia el tipo.',
      detalle: ['`numero` sigue valiendo 10.'],
      termino: 'xvalue',
      cita: { recurso: NORMA, lugar: '§9.2.9.5, párr. 1' },
    },
  ],
  relaciones: [
    { tipo: 'necesita', desde: 'comparacion', hacia: 'comprobacion', explicacion: 'Le da un sí o un no.' },
    { tipo: 'describe', desde: 'declarado', hacia: 'variable', explicacion: 'Cómo se declaró.' },
    { tipo: 'describe', desde: 'expresion', hacia: 'variable', explicacion: 'Cómo se usa.' },
    { tipo: 'describe', desde: 'movido', hacia: 'variable', explicacion: 'Cómo se ofrece a otro.' },
  ],
  recorridos: [
    {
      id: 'las-tres',
      titulo: 'De una en una',
      pasos: [
        { pieza: 'variable', texto: 'Un entero.' },
        { pieza: 'declarado', texto: 'Su nombre solo, `int`.' },
        { pieza: 'expresion', texto: 'Entre paréntesis, `int&`.' },
        { pieza: 'movido', texto: 'Con `std::move`, `int&&`.' },
        { pieza: 'comparacion', texto: 'Cada una se compara con lo que se cree.' },
        { pieza: 'comprobacion', texto: 'Si alguna es falsa, no compila.' },
      ],
    },
  ],
  fuentes: [
    { recurso: NORMA, lugar: '§9.2.9.5, párr. 1' },
    { recurso: NORMA, lugar: '§18.4.2' },
  ],
};

export default diseccion;
