import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `std::sort(v.begin(), v.end(), std::greater{});
`;

const diseccion: Diseccion = {
  id: 'dis-sort-con-comparador',
  titulo: 'Ordenar de mayor a menor',
  pregunta: '¿Qué sabe `std::sort` de `v`?',
  gramatica: 'cpp',
  texto,
  seLee: 'Ordena lo que hay desde el principio de v hasta su final, poniendo antes el mayor.',
  tramos: {
    sort: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 10 }],
    principio: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 20 }],
    final: [{ linea: 1, columna: 22, lineaFinal: 1, columnaFinal: 29 }],
    orden: [{ linea: 1, columna: 31, lineaFinal: 1, columnaFinal: 45 }],
  },
  piezas: [
    {
      id: 'sort',
      padre: null,
      nombre: '`std::sort`',
      categoria: 'norma',
      queEs: 'El algoritmo.',
      porQue:
        'Es una función suelta, y no un método de `v`. Por eso vale también para lo que no tiene métodos, como un array.',
      termino: 'algoritmo-generico',
      cita: { recurso: CPP23, lugar: '§27.8.2.1' },
    },
    {
      id: 'principio',
      padre: null,
      nombre: '`v.begin()`',
      categoria: 'norma',
      queEs: 'Un iterador al primer elemento.',
      porQue: 'Dice por dónde se empieza. Podría ser cualquier otro sitio de `v`.',
      termino: 'iterador',
    },
    {
      id: 'final',
      padre: null,
      nombre: '`v.end()`',
      categoria: 'norma',
      queEs: 'Un iterador a uno después del último.',
      porQue: 'Restándole el principio sale cuántos hay.',
      sinElla: 'No se sabría dónde parar.',
      termino: 'rango-semiabierto',
      cita: { recurso: CPP23, lugar: '§25.3.1, párr. 7' },
    },
    {
      id: 'orden',
      padre: null,
      nombre: '`std::greater{}`',
      categoria: 'norma',
      queEs: 'Un objeto que contesta si el primero tiene que ir antes que el segundo.',
      porQue: 'Aquí va antes el mayor. Las llaves crean el objeto.',
      sinElla: 'Se compara con `<`, y sale de menor a mayor.',
      detalle: [
        'Con dos iguales tiene que contestar que no. Si contesta que sí, el resultado no está definido.',
      ],
      termino: 'objeto-funcion',
      cita: { recurso: CPP23, lugar: '§27.8.1, párrs. 2 a 4' },
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'principio',
      hacia: 'sort',
      explicacion: 'De aquí sale el tipo con el que se escribe la función.',
    },
    { tipo: 'alimenta', desde: 'final', hacia: 'sort', explicacion: 'Es del mismo tipo que el principio.' },
    { tipo: 'controla', desde: 'orden', hacia: 'sort', explicacion: 'Decide quién va antes.' },
    {
      tipo: 'precede',
      desde: 'principio',
      hacia: 'final',
      explicacion: 'Sumando uno al principio se llega al final.',
    },
  ],
  recorridos: [
    {
      id: 'con-cuatro',
      titulo: 'Con 5, 3, 9 y 1',
      pasos: [
        { pieza: 'principio', texto: 'Señala el 5.' },
        { pieza: 'final', texto: 'Señala detrás del 1.' },
        { pieza: 'sort', texto: 'Hay 4 elementos, y se pueden pedir por su número.' },
        { pieza: 'orden', texto: '¿Va el 5 antes que el 3? Sí. ¿Y el 3 antes que el 9? No.' },
        { pieza: 'sort', texto: 'Quedan 9, 5, 3 y 1.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§27.8.2.1' }],
};

export default diseccion;
