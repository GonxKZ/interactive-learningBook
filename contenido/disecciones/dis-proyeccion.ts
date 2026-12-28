import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `std::ranges::sort(gente, {}, &Persona::edad);
`;

const diseccion: Diseccion = {
  id: 'dis-proyeccion',
  titulo: 'Ordenar por la edad',
  pregunta: '¿Quién llama a `&Persona::edad`?',
  gramatica: 'cpp',
  texto,
  seLee: 'Ordena gente con la comparación de siempre, mirando de cada persona la edad.',
  tramos: {
    que: [{ linea: 1, columna: 19, lineaFinal: 1, columnaFinal: 24 }],
    comparar: [{ linea: 1, columna: 26, lineaFinal: 1, columnaFinal: 28 }],
    mirar: [{ linea: 1, columna: 30, lineaFinal: 1, columnaFinal: 44 }],
  },
  piezas: [
    {
      id: 'que',
      padre: null,
      nombre: '`gente`',
      categoria: 'norma',
      queEs: 'Lo que se ordena.',
      porQue: 'Se da entero, sin decir dónde empieza ni dónde acaba.',
      cita: { recurso: CPP23, lugar: '§27.8.2.1' },
    },
    {
      id: 'comparar',
      padre: null,
      nombre: '`{}`',
      categoria: 'norma',
      queEs: 'La comparación, que se deja como está.',
      porQue:
        'Hay que poner algo, porque lo que interesa viene detrás. Las llaves vacías dan un `std::ranges::less`, que compara con `<`.',
      sinElla: '`&Persona::edad` caería en el sitio de la comparación, y no compilaría.',
      cita: { recurso: CPP23, lugar: '§27.8.2.1' },
    },
    {
      id: 'mirar',
      padre: null,
      nombre: '`&Persona::edad`',
      categoria: 'norma',
      queEs: 'Lo que se mira de cada persona. La norma lo llama proyección.',
      porQue: 'El algoritmo se lo aplica a cada una, con la operación INVOKE, antes de comparar.',
      sinElla: 'Compararía personas enteras, y `Persona` no tiene `<`.',
      detalle: [
        'También valen una función, una lambda o un método sin parámetros.',
        'Se mueven las personas enteras. La edad solo sirve para decidir el orden.',
      ],
      termino: 'puntero-a-miembro',
      cita: { recurso: CPP23, lugar: '§3.44 y §27.8.1, párr. 5' },
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'que', hacia: 'mirar', explicacion: 'Pasa por aquí cada persona.' },
    { tipo: 'alimenta', desde: 'mirar', hacia: 'comparar', explicacion: 'Le llegan dos edades.' },
    { tipo: 'controla', desde: 'comparar', hacia: 'que', explicacion: 'Decide quién va antes.' },
  ],
  recorridos: [
    {
      id: 'ana-y-zoe',
      titulo: 'Ana, de 31, y Zoe, de 19',
      pasos: [
        { pieza: 'que', texto: 'Tocan Ana y Zoe.' },
        { pieza: 'mirar', texto: 'De Ana sale 31, y de Zoe, 19.' },
        { pieza: 'comparar', texto: '19 es menor que 31.' },
        { pieza: 'que', texto: 'Zoe se pone delante, con su nombre y todo lo demás.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§27.8.1, párr. 5, y §27.8.2.1' }],
};

export default diseccion;
