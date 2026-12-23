import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `template <typename T>
struct Tipo<std::pair<T, T>> {
    static constexpr std::string_view es = "dos iguales";
};
`;

const diseccion: Diseccion = {
  id: 'dis-especializacion-parcial',
  titulo: 'Una versión con un hueco',
  pregunta: '¿Por qué hay dos listas entre ángulos?',
  gramatica: 'cpp',
  texto,
  seLee: 'Esta es la versión de Tipo para cualquier pareja de dos cosas del mismo tipo.',
  tramos: {
    hueco: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 21 }],
    nombre: [{ linea: 2, columna: 8, lineaFinal: 2, columnaFinal: 12 }],
    patron: [{ linea: 2, columna: 12, lineaFinal: 2, columnaFinal: 29 }],
    'patron/primera': [{ linea: 2, columna: 23, lineaFinal: 2, columnaFinal: 24 }],
    'patron/segunda': [{ linea: 2, columna: 26, lineaFinal: 2, columnaFinal: 27 }],
    cuerpo: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 58 }],
  },
  piezas: [
    {
      id: 'hueco',
      padre: null,
      nombre: '`typename T`',
      categoria: 'norma',
      queEs: 'El hueco que queda.',
      porQue:
        'No tiene por qué ser el mismo de la plantilla general. Aquí `T` es el tipo de cada mitad, y allí era el tipo entero.',
      sinElla: 'Habría que decir de qué son las dos mitades, y sería una versión completa.',
      termino: 'parametro-de-plantilla',
      cita: { recurso: N4950, lugar: '§13.7.6.1, párr. 1' },
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`Tipo`',
      categoria: 'norma',
      queEs: 'La plantilla de la que es versión.',
      porQue: 'La general tiene que estar declarada antes.',
      sinElla: 'No se sabría de qué es versión.',
      termino: 'plantilla-de-clase',
      cita: { recurso: N4950, lugar: '§13.7.6.1, párr. 1' },
    },
    {
      id: 'patron',
      padre: null,
      nombre: '`<std::pair<T, T>>`',
      categoria: 'norma',
      queEs: 'El patrón.',
      porQue: 'Lo que se haya pedido se compara con él, y si encaja, de ahí sale `T`.',
      sinElla: 'Sin la segunda lista sería otra vez la plantilla general.',
      termino: 'especializacion-parcial',
      cita: { recurso: N4950, lugar: '§13.7.6.2, párr. 2' },
    },
    {
      id: 'patron/primera',
      padre: 'patron',
      nombre: 'La primera `T`',
      categoria: 'norma',
      queEs: 'El tipo de la primera mitad.',
      porQue: 'Propone un valor para `T`.',
    },
    {
      id: 'patron/segunda',
      padre: 'patron',
      nombre: 'La segunda `T`',
      categoria: 'norma',
      queEs: 'El tipo de la segunda.',
      porQue: 'Tiene que proponer el mismo. Si no, no encaja.',
      sinElla: 'Con una sola no se podría pedir que fueran iguales.',
    },
    {
      id: 'cuerpo',
      padre: null,
      nombre: '`static constexpr std::string_view es`',
      categoria: 'norma',
      queEs: 'Lo que tiene dentro.',
      porQue: 'Se escribe entero, como en una versión completa.',
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'patron/primera', hacia: 'hueco', explicacion: 'Le propone un tipo.' },
    {
      tipo: 'acuerda',
      desde: 'patron/primera',
      hacia: 'patron/segunda',
      explicacion: 'Las dos tienen que decir lo mismo.',
    },
    { tipo: 'describe', desde: 'patron', hacia: 'nombre', explicacion: 'Dice con qué argumentos se usa.' },
    {
      tipo: 'controla',
      desde: 'patron',
      hacia: 'cuerpo',
      explicacion: 'Este cuerpo es solo para lo que encaje.',
    },
  ],
  recorridos: [
    {
      id: 'una-que-encaja',
      titulo: 'Con `std::pair<int, int>`',
      pasos: [
        { pieza: 'patron', texto: 'Se compara lo pedido con el patrón.' },
        { pieza: 'patron/primera', texto: 'La primera mitad es `int`.' },
        { pieza: 'patron/segunda', texto: 'La segunda también.' },
        { pieza: 'hueco', texto: '`T` es `int`.' },
        { pieza: 'cuerpo', texto: 'Se usa esta versión.' },
      ],
    },
    {
      id: 'una-que-no',
      titulo: 'Con `std::pair<int, long>`',
      pasos: [
        { pieza: 'patron/primera', texto: 'La primera mitad es `int`.' },
        { pieza: 'patron/segunda', texto: 'La segunda es `long`, y no están de acuerdo.' },
        { pieza: 'nombre', texto: 'No encaja, y se sigue mirando. Si no queda ninguna, se usa la general.' },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§13.7.6.2, párrs. 1 y 2' }],
};

export default diseccion;
