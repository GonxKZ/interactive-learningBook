import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `int const* (*crear(int))(double);
`;

const diseccion: Diseccion = {
  id: 'dis-crear',
  titulo: 'Una función que devuelve otra',
  pregunta: '¿Qué es de crear y qué es de lo que devuelve?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Crear es una función que recibe un int y devuelve un puntero a una función, que recibe un double y devuelve un puntero a un int constante.',
  tramos: {
    base: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 10 }],
    'puntero-fuera': [{ linea: 1, columna: 10, lineaFinal: 1, columnaFinal: 11 }],
    parentesis: [
      { linea: 1, columna: 12, lineaFinal: 1, columnaFinal: 13 },
      { linea: 1, columna: 24, lineaFinal: 1, columnaFinal: 25 },
    ],
    'puntero-dentro': [{ linea: 1, columna: 13, lineaFinal: 1, columnaFinal: 14 }],
    nombre: [{ linea: 1, columna: 14, lineaFinal: 1, columnaFinal: 19 }],
    'recibe-int': [{ linea: 1, columna: 19, lineaFinal: 1, columnaFinal: 24 }],
    'recibe-double': [{ linea: 1, columna: 25, lineaFinal: 1, columnaFinal: 33 }],
  },
  piezas: [
    {
      id: 'base',
      padre: null,
      nombre: '`int const`',
      categoria: 'norma',
      queEs: 'Donde acaba la lectura. Un entero que no se puede cambiar por este camino.',
      porQue: 'Los dos son especificadores, y da igual cuál vaya antes.',
      termino: 'especificador-de-declaracion',
      capitulo: 'type-id-y-const',
    },
    {
      id: 'puntero-fuera',
      padre: null,
      nombre: 'El asterisco de fuera',
      categoria: 'norma',
      queEs: 'Lo que devuelve la función de dentro es un puntero.',
      porQue: 'Está fuera de los paréntesis, así que se lee el penúltimo.',
      sinElla: 'La función devolvería el número, y no dónde está.',
      cita: { recurso: N4950, lugar: '§9.3.4.2, párr. 1' },
    },
    {
      id: 'parentesis',
      padre: null,
      nombre: 'Los paréntesis que agrupan',
      categoria: 'norma',
      queEs: 'Encierran `*crear(int)`.',
      porQue: 'Sin ellos, `(double)` iría pegado a `(int)`, y ninguna función devuelve una función.',
      sinElla: '`int const* *crear(int)(double)` no compila.',
      cita: { recurso: N4950, lugar: '§9.3.4.1, párr. 8' },
    },
    {
      id: 'puntero-dentro',
      padre: null,
      nombre: 'El asterisco de dentro',
      categoria: 'norma',
      queEs: 'Lo que devuelve `crear` es un puntero.',
      porQue: 'Se lee después de `(int)`, que va pegado al nombre por la derecha.',
      sinElla: '`crear` devolvería una función, y eso está prohibido.',
      termino: 'puntero-a-funcion',
      cita: { recurso: N4950, lugar: '§9.3.4.2, párr. 1' },
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`crear`',
      categoria: 'norma',
      queEs: 'Por aquí se empieza.',
      porQue: 'Entre tanto tipo es el único nombre nuevo.',
    },
    {
      id: 'recibe-int',
      padre: null,
      nombre: 'Los parámetros de `crear`',
      categoria: 'norma',
      queEs: '`crear` es una función que recibe un `int`.',
      porQue: 'Van pegados al nombre, y la derecha se lee antes que la izquierda.',
      sinElla: '`crear` sería un puntero a función, una variable.',
      cita: { recurso: N4950, lugar: '§9.3.4.6, párr. 1' },
    },
    {
      id: 'recibe-double',
      padre: null,
      nombre: 'Los parámetros de la otra',
      categoria: 'norma',
      queEs: 'Lo que recibe la función a la que señala lo devuelto.',
      porQue: 'Están al otro lado de los paréntesis que agrupan. No son de `crear`.',
      sinElla: 'El puntero devuelto señalaría a un puntero, y no a una función.',
      cita: { recurso: N4950, lugar: '§9.3.4.6, párr. 1' },
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'recibe-int',
      hacia: 'puntero-dentro',
      explicacion: 'La derecha antes que la izquierda.',
    },
    {
      tipo: 'precede',
      desde: 'puntero-dentro',
      hacia: 'recibe-double',
      explicacion: 'Al salir de los paréntesis, otra vez la derecha.',
    },
    {
      tipo: 'precede',
      desde: 'recibe-double',
      hacia: 'puntero-fuera',
      explicacion: 'Y otra vez la izquierda.',
    },
    { tipo: 'describe', desde: 'puntero-fuera', hacia: 'base', explicacion: 'Señala a uno de estos.' },
    {
      tipo: 'describe',
      desde: 'recibe-int',
      hacia: 'nombre',
      explicacion: 'Dice que `crear` es una función.',
    },
    {
      tipo: 'controla',
      desde: 'parentesis',
      hacia: 'puntero-dentro',
      explicacion: 'Lo separan de `(double)`.',
    },
  ],
  recorridos: [
    {
      id: 'leer',
      titulo: 'La lectura entera',
      pasos: [
        { pieza: 'nombre', texto: '`crear` es…' },
        { pieza: 'recibe-int', texto: '…una función que recibe un `int` y devuelve…' },
        { pieza: 'puntero-dentro', texto: '…un puntero a…' },
        { pieza: 'recibe-double', texto: '…una función que recibe un `double` y devuelve…' },
        { pieza: 'puntero-fuera', texto: '…un puntero a…' },
        { pieza: 'base', texto: '…un `int` constante.' },
      ],
    },
    {
      id: 'usar',
      titulo: 'El uso sigue el mismo camino',
      pasos: [
        { pieza: 'recibe-int', texto: '`crear(1)` da un puntero a función.' },
        { pieza: 'recibe-double', texto: '`crear(1)(7.5)` llama a esa función y da un puntero.' },
        { pieza: 'puntero-fuera', texto: '`*crear(1)(7.5)` llega al número.' },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§9.3.4' }],
};

export default diseccion;
