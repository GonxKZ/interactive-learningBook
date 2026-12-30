import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `template <typename It>
Pila(It, It) -> Pila<typename std::iterator_traits<It>::value_type>;
`;

const diseccion: Diseccion = {
  id: 'dis-guia-de-deduccion',
  titulo: 'Una guía para una pila',
  pregunta: '¿Qué hay a cada lado de la flecha?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Si se construye una Pila con dos cosas del mismo tipo It, es una Pila de lo que haya donde señala un It.',
  tramos: {
    hueco: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 22 }],
    llamada: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 13 }],
    flecha: [{ linea: 2, columna: 14, lineaFinal: 2, columnaFinal: 16 }],
    clase: [{ linea: 2, columna: 17, lineaFinal: 2, columnaFinal: 68 }],
    'clase/tipo': [{ linea: 2, columna: 22, lineaFinal: 2, columnaFinal: 67 }],
  },
  piezas: [
    {
      id: 'hueco',
      padre: null,
      nombre: '`typename It`',
      categoria: 'norma',
      queEs: 'El hueco de la guía, que se deduce de los argumentos.',
      porQue: 'Es otro que el de la clase. La pila tiene un `T`, y aquí no sale.',
      sinElla: 'Haría falta una guía por cada tipo de iterador.',
      termino: 'parametro-de-plantilla',
    },
    {
      id: 'llamada',
      padre: null,
      nombre: '`Pila(It, It)`',
      categoria: 'norma',
      queEs: 'Los argumentos con los que se construye.',
      porQue: 'Se compara con ellos igual que los parámetros de una función.',
      sinElla: 'No se sabría cuándo aplicarla.',
      detalle: ['Lleva el nombre de la clase, y nadie la puede llamar.'],
      cita: { recurso: N4950, lugar: '§13.7.2.3, párr. 1' },
    },
    {
      id: 'flecha',
      padre: null,
      nombre: '`->`',
      categoria: 'norma',
      queEs: 'Separa lo que llega de la clase que sale.',
      porQue: 'Es la misma flecha con la que una función dice qué devuelve. Aquí no se devuelve nada.',
      sinElla: 'Sería la declaración de un constructor fuera de su clase, y no compila.',
    },
    {
      id: 'clase',
      padre: null,
      nombre: '`Pila<…>`',
      categoria: 'norma',
      queEs: 'La clase que se elige.',
      porQue: 'Se escribe completa, con sus argumentos.',
      sinElla: 'El compilador seguiría sin saber de qué es la pila.',
      termino: 'guia-de-deduccion',
      cita: { recurso: N4950, lugar: '§13.7.2.3, párr. 3' },
    },
    {
      id: 'clase/tipo',
      padre: 'clase',
      nombre: '`typename std::iterator_traits<It>::value_type`',
      categoria: 'norma',
      queEs: 'El tipo de los elementos que recorre ese iterador.',
      porQue:
        '`std::iterator_traits` es una plantilla de la biblioteca que contesta preguntas sobre iteradores.',
      detalle: ['`typename` avisa de que lo que viene es el nombre de un tipo.'],
      capitulo: 'nombres-dependientes',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'hueco',
      hacia: 'llamada',
      explicacion: 'Los dos argumentos tienen que ser del mismo tipo.',
    },
    { tipo: 'controla', desde: 'flecha', hacia: 'clase', explicacion: 'Dice qué lado es la respuesta.' },
    { tipo: 'alimenta', desde: 'clase/tipo', hacia: 'clase', explicacion: 'Es lo que va entre los ángulos.' },
    { tipo: 'necesita', desde: 'clase/tipo', hacia: 'hueco', explicacion: 'Se lo pregunta a `It`.' },
  ],
  recorridos: [
    {
      id: 'tres-nombres',
      titulo: '`Pila pila(nombres.begin(), nombres.end())`',
      pasos: [
        { pieza: 'llamada', texto: 'Llegan dos iteradores de un vector de `std::string`.' },
        { pieza: 'hueco', texto: '`It` es ese tipo de iterador.' },
        { pieza: 'clase/tipo', texto: 'Los elementos que recorre son `std::string`.' },
        { pieza: 'clase', texto: 'La clase es `Pila<std::string>`.' },
      ],
    },
  ],
  fuentes: [
    { recurso: N4950, lugar: '§13.7.2.3' },
    { recurso: N4950, lugar: '§12.2.2.9' },
  ],
};

export default diseccion;
