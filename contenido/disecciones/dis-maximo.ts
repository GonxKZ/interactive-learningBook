import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';
const STROUSTRUP = '08-paper-1988-stroustrup-parameterized-types';

const texto = `template <typename T>
T maximo(T a, T b) {
    return a < b ? b : a;
}

double mayor = maximo<double>(1, 2.5);
`;

const diseccion: Diseccion = {
  id: 'dis-maximo',
  titulo: 'Una plantilla y una llamada',
  pregunta: '¿Qué se decide al compilar y qué al ejecutar?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Para cualquier tipo T, maximo recibe dos valores de tipo T y devuelve uno de tipo T, el mayor según el menor que de T; mayor es un double que se inicia con la función en la que T es double, llamada con 1 y 2.5.',
  tramos: {
    cabecera: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 9 }],
    hueco: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 21 }],
    retorno: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 2 }],
    nombre: [{ linea: 2, columna: 3, lineaFinal: 2, columnaFinal: 9 }],
    entradas: [{ linea: 2, columna: 10, lineaFinal: 2, columnaFinal: 18 }],
    comparacion: [{ linea: 3, columna: 12, lineaFinal: 3, columnaFinal: 17 }],
    eleccion: [{ linea: 3, columna: 18, lineaFinal: 3, columnaFinal: 25 }],
    relleno: [{ linea: 6, columna: 22, lineaFinal: 6, columnaFinal: 30 }],
    llamada: [{ linea: 6, columna: 30, lineaFinal: 6, columnaFinal: 38 }],
  },
  piezas: [
    {
      id: 'cabecera',
      padre: null,
      nombre: '`template`',
      categoria: 'norma',
      queEs: 'La palabra que avisa de que viene una plantilla.',
      porQue:
        'Stroustrup la puso para que fuera fácil encontrarlas, para las personas y para las herramientas.',
      sinElla: '`T` no significaría nada, y la línea siguiente no compilaría.',
      termino: 'plantilla',
      cita: { recurso: STROUSTRUP, lugar: '§2, pág. 2' },
    },
    {
      id: 'hueco',
      padre: null,
      nombre: '`typename T`',
      categoria: 'norma',
      queEs: 'El hueco, que es un tipo y se llama `T`.',
      porQue: 'Con `class T` sería lo mismo.',
      sinElla: 'No habría nada que rellenar.',
      termino: 'parametro-de-plantilla',
      cita: { recurso: N4950, lugar: '§13.2, párr. 2' },
    },
    {
      id: 'retorno',
      padre: null,
      nombre: 'La `T` de delante',
      categoria: 'norma',
      queEs: 'El tipo de lo que devuelve.',
      porQue: 'Es la misma `T` que la de los parámetros. Si entran textos, sale un texto.',
      sinElla: 'No se sabría de qué tipo es lo que sale.',
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`maximo`',
      categoria: 'norma',
      queEs: 'El nombre de la plantilla.',
      porQue: 'El de cada función que sale de ella lleva además el tipo, como `maximo<double>`.',
      termino: 'plantilla-de-funcion',
    },
    {
      id: 'entradas',
      padre: null,
      nombre: '`T a, T b`',
      categoria: 'norma',
      queEs: 'Dos valores del mismo tipo.',
      porQue: 'Al ser la misma `T`, no se puede mezclar un `int` y un `double` sin decirlo.',
      sinElla: 'No habría nada que comparar.',
    },
    {
      id: 'comparacion',
      padre: null,
      nombre: '`a < b`',
      categoria: 'norma',
      queEs: 'El `<` del tipo que haya en el hueco.',
      porQue:
        'Para `int` compara enteros, y para `std::string`, letra a letra. Si el tipo no tiene `<`, el error sale aquí.',
      sinElla: 'No se sabría cuál devolver.',
    },
    {
      id: 'eleccion',
      padre: null,
      nombre: '`? b : a`',
      categoria: 'norma',
      queEs: 'Devuelve `b` si `a` es menor, y `a` en los demás casos.',
      porQue: 'Cuando empatan sale `a`. La firma no lo dice.',
      sinElla: '`maximo` devolvería un sí o un no.',
    },
    {
      id: 'relleno',
      padre: null,
      nombre: '`<double>`',
      categoria: 'norma',
      queEs: 'Lo que se pone en el hueco, escrito a mano.',
      porQue:
        'Se decide al compilar. Sin él, el compilador lo deduciría de los argumentos, y aquí no puede porque son de dos tipos.',
      sinElla: 'La llamada no compilaría.',
      termino: 'argumento-de-plantilla',
    },
    {
      id: 'llamada',
      padre: null,
      nombre: '`(1, 2.5)`',
      categoria: 'norma',
      queEs: 'Los argumentos de la función, como en cualquier llamada.',
      porQue: 'Llegan al ejecutar. El 1 se convierte en `double` porque eso es lo que pide `maximo<double>`.',
      sinElla: 'No se llamaría a nadie.',
      cita: { recurso: N4950, lugar: '§13.10.2, párr. 7' },
    },
  ],
  relaciones: [
    { tipo: 'describe', desde: 'cabecera', hacia: 'nombre', explicacion: 'Dice que es una plantilla.' },
    { tipo: 'necesita', desde: 'hueco', hacia: 'cabecera', explicacion: 'Solo hay huecos en una plantilla.' },
    { tipo: 'alimenta', desde: 'hueco', hacia: 'retorno', explicacion: 'Es la misma `T`.' },
    { tipo: 'alimenta', desde: 'hueco', hacia: 'entradas', explicacion: 'Es la misma `T`.' },
    { tipo: 'necesita', desde: 'comparacion', hacia: 'entradas', explicacion: 'Compara los dos.' },
    { tipo: 'necesita', desde: 'eleccion', hacia: 'comparacion', explicacion: 'Según lo que dé, elige.' },
    { tipo: 'necesita', desde: 'eleccion', hacia: 'retorno', explicacion: 'Tiene que devolver un `T`.' },
    { tipo: 'alimenta', desde: 'relleno', hacia: 'hueco', explicacion: 'Pone `double` en el sitio de `T`.' },
    { tipo: 'alimenta', desde: 'llamada', hacia: 'entradas', explicacion: 'El 1 va a `a` y el 2.5, a `b`.' },
  ],
  recorridos: [
    {
      id: 'momentos',
      titulo: 'Primero al compilar y luego al ejecutar',
      pasos: [
        { pieza: 'relleno', texto: 'El compilador lee que `T` es `double`.' },
        { pieza: 'hueco', texto: 'Rellena el hueco en toda la plantilla.' },
        { pieza: 'comparacion', texto: 'Elige el `<` de los `double` y genera la función.' },
        { pieza: 'llamada', texto: 'Ya en marcha, el programa la llama con 1.0 y 2.5.' },
        { pieza: 'eleccion', texto: '1.0 es menor, así que devuelve 2.5.' },
      ],
    },
  ],
  fuentes: [
    { recurso: N4950, lugar: '§13.1' },
    { recurso: STROUSTRUP, lugar: '§2, pág. 2' },
  ],
};

export default diseccion;
