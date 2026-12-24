import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `template <typename T>
concept Sumable = requires(T a, T b) {
    { a + b } -> std::same_as<T>;
};
`;

const diseccion: Diseccion = {
  id: 'dis-sumable',
  titulo: 'Una pregunta sobre un tipo, con nombre',
  pregunta: '¿Dónde dice que el resultado tiene que ser también un `T`?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Un tipo T es Sumable si, con dos objetos a y b de ese tipo, se puede escribir a más b, y lo que sale es también un T.',
  tramos: {
    hueco: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 21 }],
    nombre: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 16 }],
    pregunta: [{ linea: 2, columna: 19, lineaFinal: 2, columnaFinal: 27 }],
    objetos: [{ linea: 2, columna: 27, lineaFinal: 2, columnaFinal: 37 }],
    suma: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 14 }],
    resultado: [{ linea: 3, columna: 15, lineaFinal: 3, columnaFinal: 33 }],
  },
  piezas: [
    {
      id: 'hueco',
      padre: null,
      nombre: '`typename T`',
      categoria: 'norma',
      queEs: 'El tipo por el que se pregunta.',
      porQue: 'Al escribir `Sumable<int>`, `T` es `int`.',
      sinElla: 'No habría a quién preguntar.',
      termino: 'parametro-de-plantilla',
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`concept Sumable`',
      categoria: 'norma',
      queEs: 'El nombre de la condición.',
      porQue: 'Se puede poner en cualquier sitio donde valga un `bool`, y delante de una `T`.',
      sinElla: 'Habría que copiar la condición en cada plantilla que la use.',
      termino: 'concepto',
      cita: { recurso: N4950, lugar: '§13.7.9, párrs. 1 y 2' },
    },
    {
      id: 'pregunta',
      padre: null,
      nombre: '`requires`',
      categoria: 'norma',
      queEs: 'Lo que empieza la pregunta.',
      porQue: 'Todo lo que va detrás, entre llaves, se tiene que poder escribir. El resultado es un `bool`.',
      termino: 'expresion-requires',
      cita: { recurso: N4950, lugar: '§7.5.7.1, párrs. 1 y 2' },
    },
    {
      id: 'objetos',
      padre: null,
      nombre: '`(T a, T b)`',
      categoria: 'norma',
      queEs: 'Dos objetos que no existen.',
      porQue:
        'Hacen falta para poder escribir la suma. Nadie los construye, así que da igual que `T` no se pueda crear.',
      sinElla: 'Habría que escribir `std::declval<T>() + std::declval<T>()`.',
      cita: { recurso: N4950, lugar: '§7.5.7.1, párr. 4' },
    },
    {
      id: 'suma',
      padre: null,
      nombre: '`{ a + b }`',
      categoria: 'norma',
      queEs: 'Lo que se tiene que poder escribir.',
      porQue: 'No se calcula. Solo se mira si esa suma existe.',
      sinElla: 'El concepto no pediría nada.',
      termino: 'requisito-compuesto',
      cita: { recurso: N4950, lugar: '§7.5.7.4, párr. 1' },
    },
    {
      id: 'resultado',
      padre: null,
      nombre: '`-> std::same_as<T>`',
      categoria: 'norma',
      queEs: 'Lo que tiene que cumplir el tipo de la suma.',
      porQue: 'El compilador pone ese tipo delante, y pregunta `std::same_as<el de la suma, T>`.',
      sinElla: '`short` contestaría que sí, aunque sumando dos salga un `int`.',
      cita: { recurso: N4950, lugar: '§7.5.7.4, párr. 1' },
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'hueco', hacia: 'objetos', explicacion: 'Son de ese tipo.' },
    { tipo: 'alimenta', desde: 'objetos', hacia: 'suma', explicacion: 'Es lo que se suma.' },
    { tipo: 'alimenta', desde: 'suma', hacia: 'resultado', explicacion: 'Entrega su tipo.' },
    {
      tipo: 'controla',
      desde: 'suma',
      hacia: 'pregunta',
      explicacion: 'Si no se puede escribir, la respuesta es que no.',
    },
    { tipo: 'controla', desde: 'resultado', hacia: 'pregunta', explicacion: 'Si el tipo es otro, también.' },
    {
      tipo: 'alimenta',
      desde: 'pregunta',
      hacia: 'nombre',
      explicacion: 'El nombre vale lo que haya contestado.',
    },
  ],
  recorridos: [
    {
      id: 'con-un-short',
      titulo: '`Sumable<short>`',
      pasos: [
        { pieza: 'hueco', texto: '`T` es `short`.' },
        { pieza: 'objetos', texto: 'Se supone que hay dos.' },
        { pieza: 'suma', texto: 'La suma se puede escribir, y es un `int`.' },
        { pieza: 'resultado', texto: 'Se pregunta si `int` y `short` son el mismo tipo. No lo son.' },
        { pieza: 'nombre', texto: '`Sumable<short>` es `false`.' },
      ],
    },
    {
      id: 'con-dos-punteros',
      titulo: '`Sumable<int*>`',
      pasos: [
        { pieza: 'objetos', texto: 'Se supone que hay dos punteros.' },
        { pieza: 'suma', texto: 'Dos punteros no se pueden sumar. No es un error.' },
        { pieza: 'pregunta', texto: 'La respuesta es que no, y lo de detrás ya no se mira.' },
      ],
    },
  ],
  fuentes: [
    { recurso: N4950, lugar: '§7.5.7.1' },
    { recurso: N4950, lugar: '§7.5.7.4' },
    { recurso: N4950, lugar: '§13.7.9' },
  ],
};

export default diseccion;
