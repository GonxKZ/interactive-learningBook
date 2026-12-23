import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';
const C23 = '04-especificacion-2024-wg14-c23-n3220';

const texto = `printf("%zu %zu\\n", sizeof('a'), sizeof("a"));
`;

const diseccion: Diseccion = {
  id: 'dis-sizeof-de-un-caracter',
  titulo: 'Cuánto mide una letra y cuánto un texto de una letra',
  pregunta: '¿Por qué salen 4 y 2 en C, y 1 y 2 en C++?',
  gramatica: 'cpp',
  texto,
  seLee: 'Escribe cuántos bytes ocupa el carácter a y cuántos ocupa el texto a.',
  tramos: {
    formato: [{ linea: 1, columna: 8, lineaFinal: 1, columnaFinal: 19 }],
    letra: [{ linea: 1, columna: 21, lineaFinal: 1, columnaFinal: 32 }],
    'letra/comillas': [{ linea: 1, columna: 28, lineaFinal: 1, columnaFinal: 31 }],
    texto: [{ linea: 1, columna: 34, lineaFinal: 1, columnaFinal: 45 }],
    'texto/comillas': [{ linea: 1, columna: 41, lineaFinal: 1, columnaFinal: 44 }],
  },
  piezas: [
    {
      id: 'formato',
      padre: null,
      nombre: '`"%zu %zu\\n"`',
      categoria: 'norma',
      queEs: 'Dos números del tipo que da `sizeof`.',
      porQue: '`%d` espera un `int`, y `sizeof` da un `size_t`, que en x86-64 es el doble de ancho.',
    },
    {
      id: 'letra',
      padre: null,
      nombre: "`sizeof('a')`",
      categoria: 'norma',
      queEs: 'Cuánto ocupa el tipo de lo que hay entre los paréntesis.',
      porQue: 'Es la forma más corta de preguntarle al compilador qué tipo le pone a algo.',
      cifras: [
        {
          nombre: 'En C',
          valor: '4 bytes',
          categoria: 'observacion',
          matiz: 'con GCC 15.2 y Clang 21 en x86-64',
        },
        {
          nombre: 'En C++',
          valor: '1 byte',
          categoria: 'norma',
          cita: { recurso: N4950, lugar: '§7.6.2.5, párr. 1' },
        },
      ],
    },
    {
      id: 'letra/comillas',
      padre: 'letra',
      nombre: "`'a'`",
      categoria: 'norma',
      queEs: 'El número de la letra a, 97. En C es un `int` y en C++, un `char`.',
      porQue:
        'C++ lo cambió para poder elegir entre dos funciones que se llaman igual, una de números y otra de letras.',
      cita: { recurso: N4950, lugar: '§C.6.2, párr. 2' },
    },
    {
      id: 'texto',
      padre: null,
      nombre: '`sizeof("a")`',
      categoria: 'norma',
      queEs: 'Cuánto ocupa un array de dos `char`. Sale 2 en los dos lenguajes.',
      porQue: 'Al meterlo en `sizeof`, el array no se convierte en puntero. Se ve su tamaño entero.',
    },
    {
      id: 'texto/comillas',
      padre: 'texto',
      nombre: '`"a"`',
      categoria: 'norma',
      queEs: 'Un texto. Dentro están la letra y un cero.',
      porQue: 'El cero del final es lo que dice dónde acaba.',
      sinElla: 'Las funciones que leen textos seguirían leyendo lo que hubiera detrás.',
      detalle: [
        'En C se guarda en un array de `char` y en C++, en uno de `const char`. Los dos miden lo mismo.',
      ],
      cita: { recurso: N4950, lugar: '§C.6.2, párr. 4' },
    },
  ],
  relaciones: [
    { tipo: 'controla', desde: 'letra/comillas', hacia: 'letra', explicacion: 'Su tipo es lo que se mide.' },
    {
      tipo: 'controla',
      desde: 'texto/comillas',
      hacia: 'texto',
      explicacion: 'También cuenta el cero del final.',
    },
    {
      tipo: 'describe',
      desde: 'formato',
      hacia: 'letra',
      explicacion: 'Dice cómo se escribe el primer número.',
    },
    { tipo: 'describe', desde: 'formato', hacia: 'texto', explicacion: 'Y el segundo.' },
    {
      tipo: 'compite',
      desde: 'letra/comillas',
      hacia: 'texto/comillas',
      explicacion: 'Las comillas simples dan un número. Las dobles, un array.',
    },
  ],
  recorridos: [
    {
      id: 'en-los-dos',
      titulo: 'En los dos lenguajes',
      pasos: [
        { pieza: 'letra/comillas', texto: 'En C es un `int`. En C++ es un `char`.' },
        { pieza: 'letra', texto: 'Por eso salen 4 y 1.' },
        { pieza: 'texto/comillas', texto: 'Aquí no hay diferencia, un array de dos.' },
        { pieza: 'texto', texto: 'Y sale 2 en ambos.' },
      ],
    },
  ],
  fuentes: [
    { recurso: N4950, lugar: '§C.6.2' },
    { recurso: C23, lugar: '§6.4.4.5, párr. 11' },
  ],
};

export default diseccion;
