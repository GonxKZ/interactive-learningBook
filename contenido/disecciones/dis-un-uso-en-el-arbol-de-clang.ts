import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CLANG = { recurso: '06-2026-clang-introduction-to-ast', lugar: '«Examining the AST»' };

/** Lo que escribe Clang, con `#7` y `#8` en lugar de las direcciones de los nodos. */
const LINEA = "DeclRefExpr #7 <col:13> 'int' lvalue ParmVar #8 'a' 'int'\n";

/** Un tramo de la única línea, desde una columna hasta la que va detrás de la última. */
const de = (columna: number, columnaFinal: number) =>
  [{ linea: 1, columna, lineaFinal: 1, columnaFinal }] as const;

const diseccion: Diseccion = {
  id: 'dis-un-uso-en-el-arbol-de-clang',
  titulo: 'La línea de la `a` en el árbol de Clang',
  pregunta: '¿Qué sabe Clang de un nombre cuando aparece en una expresión?',
  gramatica: 'txt',
  texto: LINEA,
  seLee:
    'Soy un nombre que se usa en la columna 13. Mi tipo es int, y se me puede dar un valor. Me refiero al parámetro que se declaró en el nodo 8, que se llama a y es un int.',
  tramos: {
    clase: de(1, 12),
    identidad: de(13, 15),
    sitio: de(16, 24),
    tipo: de(25, 30),
    lvalue: de(31, 37),
    declaracion: de(38, 58),
    'declaracion/clase': de(38, 45),
    'declaracion/identidad': de(46, 48),
    'declaracion/nombre': de(49, 52),
    'declaracion/tipo': de(53, 58),
  },
  piezas: [
    {
      id: 'clase',
      padre: null,
      nombre: 'La clase de nodo',
      categoria: 'implementacion',
      queEs: 'Una expresión que consiste en nombrar algo declarado antes.',
      porQue: 'Cada clase tiene su comprobación. De esta se encarga la búsqueda de nombres.',
      cita: CLANG,
    },
    {
      id: 'identidad',
      padre: null,
      nombre: 'Qué nodo es',
      categoria: 'implementacion',
      queEs:
        'El número de este nodo. Donde pone `#7`, Clang escribe la dirección del nodo en su propia memoria.',
      porQue: 'Con él, otra línea puede hablar de este nodo.',
      sinElla: 'Habría que distinguir las tres `x` por su sitio en el archivo.',
      cita: CLANG,
    },
    {
      id: 'sitio',
      padre: null,
      nombre: 'Dónde está escrito',
      categoria: 'implementacion',
      queEs: 'La columna 13, en la misma línea que el nodo de antes.',
      porQue: 'De aquí salen la línea y la columna de los mensajes de error.',
      sinElla: 'Un error de tipos no podría señalar el sitio.',
      cita: CLANG,
    },
    {
      id: 'tipo',
      padre: null,
      nombre: 'El tipo de la expresión',
      categoria: 'implementacion',
      queEs: '`int`. Todas las expresiones llevan el suyo entre comillas.',
      porQue: 'Es lo que mira el nodo de encima. El `+` ve un `int` y un `double` y pide una conversión.',
      sinElla: 'No se sabría qué suma hay que hacer.',
      cita: CLANG,
    },
    {
      id: 'lvalue',
      padre: null,
      nombre: 'Es un sitio de la memoria',
      ingles: 'lvalue',
      categoria: 'norma',
      queEs:
        'La expresión nombra una variable, que tiene un sitio en la memoria. El valor que hay dentro todavía no se ha leído.',
      porQue:
        'Por eso lleva encima un `ImplicitCastExpr` con `LValueToRValue`, que es leerlo. En `a = 3` no estaría.',
      sinElla: 'No se distinguiría leer `a` de poder cambiarla.',
      cita: { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.3.2.1, ¶1 y ¶2' },
    },
    {
      id: 'declaracion',
      padre: null,
      nombre: 'A quién se refiere',
      categoria: 'implementacion',
      queEs: 'La declaración que ha encontrado al resolver el nombre.',
      porQue: 'El resto del compilador no vuelve a buscar. Sigue este hilo.',
      sinElla: 'Solo quedaría la letra `a`.',
      termino: 'resolucion-de-nombres',
      cita: CLANG,
    },
    {
      id: 'declaracion/clase',
      padre: 'declaracion',
      nombre: 'Un parámetro',
      categoria: 'implementacion',
      queEs: '`ParmVar`. De una variable corriente pondría `Var`.',
      porQue: 'Un parámetro ya tiene valor al empezar la función.',
    },
    {
      id: 'declaracion/identidad',
      padre: 'declaracion',
      nombre: 'El nodo de su declaración',
      categoria: 'implementacion',
      queEs: 'El número que lleva el `ParmVarDecl` de `a`, unas líneas más arriba en el árbol completo.',
      porQue:
        'Dos usos de la misma variable llevan aquí el mismo número, y dos variables que se llaman igual, números distintos.',
      sinElla: 'El nombre y el tipo no bastan. Las tres `x` de `sombra.c` son `int`.',
    },
    {
      id: 'declaracion/nombre',
      padre: 'declaracion',
      nombre: 'Cómo se llama',
      categoria: 'implementacion',
      queEs: '`a`. Está para quien lee el árbol y para los mensajes.',
      porQue: 'El compilador ya no lo necesita para encontrar nada.',
    },
    {
      id: 'declaracion/tipo',
      padre: 'declaracion',
      nombre: 'Cómo se declaró',
      categoria: 'implementacion',
      queEs: '`int`, el tipo escrito en la declaración.',
      porQue: 'De él sale el tipo de la expresión, que está al principio de la línea.',
      sinElla: 'La expresión no tendría tipo.',
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'clase',
      hacia: 'declaracion',
      explicacion: 'Que sea un `DeclRefExpr` quiere decir que lleva detrás una declaración.',
    },
    {
      tipo: 'alimenta',
      desde: 'declaracion/tipo',
      hacia: 'tipo',
      explicacion: 'Un nombre tiene el tipo con el que se declaró.',
    },
    {
      tipo: 'describe',
      desde: 'declaracion/identidad',
      hacia: 'declaracion/nombre',
      explicacion: 'Dice cuál de las que se llaman así es.',
    },
    {
      tipo: 'describe',
      desde: 'sitio',
      hacia: 'identidad',
      explicacion: 'Une el nodo con el texto del que sale.',
    },
    {
      tipo: 'controla',
      desde: 'declaracion/clase',
      hacia: 'lvalue',
      explicacion: 'Un parámetro es una variable, y tiene un sitio en la memoria.',
    },
  ],
  recorridos: [
    {
      id: 'del-nombre-a-la-variable',
      titulo: 'De la letra a la variable',
      pasos: [
        { pieza: 'sitio', texto: 'En la columna 13 del programa hay una `a`.' },
        { pieza: 'declaracion/nombre', texto: 'Se busca ese nombre en los ámbitos abiertos.' },
        { pieza: 'declaracion/identidad', texto: 'La primera que aparece es la del nodo 8.' },
        { pieza: 'declaracion/tipo', texto: 'Se declaró `int`.' },
        { pieza: 'tipo', texto: 'Así que esta expresión es un `int`.' },
      ],
    },
  ],
  fuentes: [CLANG],
};

export default diseccion;
