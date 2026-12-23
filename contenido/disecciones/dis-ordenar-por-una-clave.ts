import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const texto = `std::stable_sort(meta.begin(), meta.end(),
                 [](const Llegada& a, const Llegada& b) { return a.minutos < b.minutos; });
`;

const diseccion: Diseccion = {
  id: 'dis-ordenar-por-una-clave',
  titulo: 'Ordenar por una sola cosa',
  pregunta: '¿Qué se le está diciendo a `std::stable_sort` para que mire los minutos y no el nombre?',
  gramatica: 'cpp',
  texto: texto,
  seLee:
    'Ordena las llegadas de principio a fin. Una va antes que otra si ha tardado menos minutos, y las que empatan se quedan como estaban.',
  fuentes: [
    {
      recurso: '08-spec-2026-eel-alg-sorting',
      lugar: '[stable.sort] y [alg.sorting.general]',
    },
  ],
  tramos: {
    funcion: [
      {
        linea: 1,
        columna: 1,
        lineaFinal: 1,
        columnaFinal: 17,
      },
    ],
    desde: [
      {
        linea: 1,
        columna: 18,
        lineaFinal: 1,
        columnaFinal: 30,
      },
    ],
    hasta: [
      {
        linea: 1,
        columna: 32,
        lineaFinal: 1,
        columnaFinal: 42,
      },
    ],
    comparador: [
      {
        linea: 2,
        columna: 18,
        lineaFinal: 2,
        columnaFinal: 90,
      },
    ],
    'comparador/corchetes': [
      {
        linea: 2,
        columna: 18,
        lineaFinal: 2,
        columnaFinal: 20,
      },
    ],
    'comparador/parametros': [
      {
        linea: 2,
        columna: 20,
        lineaFinal: 2,
        columnaFinal: 56,
      },
    ],
    'comparador/cuerpo': [
      {
        linea: 2,
        columna: 57,
        lineaFinal: 2,
        columnaFinal: 90,
      },
    ],
    'comparador/cuerpo/menor': [
      {
        linea: 2,
        columna: 66,
        lineaFinal: 2,
        columnaFinal: 87,
      },
    ],
  },
  piezas: [
    {
      id: 'funcion',
      padre: null,
      nombre: 'El algoritmo',
      categoria: 'norma',
      queEs: 'Una ordenación estable.',
      porQue: 'Con `std::sort` los que empatan podrían cambiar de sitio.',
      termino: 'ordenacion-estable',
      cita: {
        recurso: '08-spec-2026-eel-alg-sorting',
        lugar: '[stable.sort], párr. 6',
      },
    },
    {
      id: 'desde',
      padre: null,
      nombre: 'Dónde empieza',
      categoria: 'norma',
      queEs: 'El primer elemento.',
      porQue:
        'El algoritmo no sabe que hay un vector. Recibe dos posiciones, y con ellas basta para ordenar solo un trozo.',
    },
    {
      id: 'hasta',
      padre: null,
      nombre: 'Dónde acaba',
      categoria: 'norma',
      queEs: 'La posición de detrás del último.',
      porQue: 'Así un trozo vacío es el que empieza donde acaba.',
    },
    {
      id: 'comparador',
      padre: null,
      nombre: 'Quién va antes',
      categoria: 'norma',
      queEs: 'Una función sin nombre, escrita donde se usa.',
      porQue: 'El compilador la conoce entera y la copia dentro del bucle, sin llamarla cada vez.',
      sinElla: 'Se usaría `<` entre dos llegadas, y como nadie lo ha definido no compilaría.',
      cita: {
        recurso: '08-spec-2026-eel-alg-sorting',
        lugar: '[alg.sorting.general], párr. 2 y 3',
      },
    },
    {
      id: 'comparador/corchetes',
      padre: 'comparador',
      nombre: 'Los corchetes',
      categoria: 'norma',
      queEs: 'Lo que la función se lleva de fuera, que aquí es nada.',
      porQue: 'Para ordenar por lo cerca que está cada una de `x` habría que poner `[x]`.',
    },
    {
      id: 'comparador/parametros',
      padre: 'comparador',
      nombre: 'Las dos que se comparan',
      categoria: 'norma',
      queEs: 'Dos llegadas, por referencia.',
      porQue: 'Sin el `&` se copiarían las dos en cada comparación.',
    },
    {
      id: 'comparador/cuerpo',
      padre: 'comparador',
      nombre: 'La respuesta',
      categoria: 'norma',
      queEs: 'Verdadero si la primera va antes.',
      porQue: 'Con un falso no se sabe si va después o si empatan.',
    },
    {
      id: 'comparador/cuerpo/menor',
      padre: 'comparador/cuerpo',
      nombre: 'Un menor, sin el igual',
      categoria: 'norma',
      queEs: 'Compara los minutos y no mira nada más.',
      porQue: 'Con `<=`, una llegada iría antes que sí misma, y eso está prohibido.',
      termino: 'orden-debil-estricto',
      cita: {
        recurso: '08-spec-2026-eel-alg-sorting',
        lugar: '[alg.sorting.general], párr. 4',
      },
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'desde',
      hacia: 'hasta',
      explicacion: 'Se ordena lo que hay entre las dos.',
    },
    {
      tipo: 'necesita',
      desde: 'funcion',
      hacia: 'comparador',
      explicacion: 'Es la única manera que tiene de saber algo de una llegada.',
    },
    {
      tipo: 'alimenta',
      desde: 'comparador/parametros',
      hacia: 'comparador/cuerpo/menor',
      explicacion: 'De cada una se leen los minutos.',
    },
    {
      tipo: 'controla',
      desde: 'comparador/cuerpo',
      hacia: 'funcion',
      explicacion: 'De la respuesta depende cuál pasa antes.',
    },
    {
      tipo: 'describe',
      desde: 'comparador/corchetes',
      hacia: 'comparador',
      explicacion: 'Dice que no usa nada de fuera.',
    },
    {
      tipo: 'describe',
      desde: 'desde',
      hacia: 'funcion',
      explicacion: 'Le dice por dónde empezar.',
    },
  ],
  recorridos: [
    {
      id: 'empate',
      titulo: 'Dos que han tardado 47 minutos',
      pasos: [
        {
          pieza: 'comparador/parametros',
          texto: '`a` es Bruno, con 47. `b` es David, con 47.',
        },
        {
          pieza: 'comparador/cuerpo/menor',
          texto: '47 no es menor que 47.',
        },
        {
          pieza: 'comparador/cuerpo',
          texto: 'Falso. Y al preguntarlo al revés, también.',
        },
        {
          pieza: 'funcion',
          texto: 'Empatan. Bruno estaba antes, y antes se queda.',
        },
      ],
    },
  ],
};

export default diseccion;
