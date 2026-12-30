import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `std::chrono::duration<double, std::milli> fotograma{16.7};
auto entero = std::chrono::duration_cast<std::chrono::milliseconds>(fotograma);
`;

const diseccion: Diseccion = {
  id: 'dis-duracion-chrono',
  titulo: 'Un tiempo que lleva la unidad en el tipo',
  pregunta: '¿Dónde pone que son milisegundos?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Fotograma es un tiempo de 16,7 milisegundos, contado con un double. Entero es ese mismo tiempo pasado a milisegundos enteros, dieciséis.',
  tramos: {
    tipo: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 42 }],
    'tipo/cuenta': [{ linea: 1, columna: 23, lineaFinal: 1, columnaFinal: 29 }],
    'tipo/periodo': [{ linea: 1, columna: 31, lineaFinal: 1, columnaFinal: 41 }],
    valor: [{ linea: 1, columna: 52, lineaFinal: 1, columnaFinal: 58 }],
    conversion: [{ linea: 2, columna: 15, lineaFinal: 2, columnaFinal: 79 }],
    'conversion/destino': [{ linea: 2, columna: 42, lineaFinal: 2, columnaFinal: 67 }],
  },
  piezas: [
    {
      id: 'tipo',
      padre: null,
      nombre: '`duration<…>`',
      categoria: 'norma',
      queEs: 'Un tiempo. Por dentro es un número, la cuenta de cuántas unidades van.',
      porQue: 'Con un `double` suelto no se sabría si son segundos o milisegundos.',
      cita: { recurso: N4950, lugar: '§29.5.1' },
    },
    {
      id: 'tipo/cuenta',
      padre: 'tipo',
      nombre: '`double`',
      categoria: 'norma',
      queEs: 'Con qué tipo se lleva la cuenta.',
      porQue: 'Con un entero no cabrían las siete décimas.',
      sinElla:
        'Hay que ponerlo siempre. `std::chrono::milliseconds` es un nombre para la versión con un entero.',
    },
    {
      id: 'tipo/periodo',
      padre: 'tipo',
      nombre: '`std::milli`',
      categoria: 'norma',
      queEs: 'Cuánto dura una unidad, en segundos. Es la fracción 1/1000.',
      porQue: 'Al ser parte del tipo, el compilador la sabe y puede convertir. En la memoria no se guarda.',
      sinElla: 'Sin él son segundos.',
      cita: { recurso: N4950, lugar: '§29.5.1, párr. 6' },
    },
    {
      id: 'valor',
      padre: null,
      nombre: '`{16.7}`',
      categoria: 'norma',
      queEs: 'La cuenta con la que empieza.',
      porQue: 'El constructor es `explicit`, así que hay que poner las llaves. `= 16.7` no compila.',
      cita: { recurso: N4950, lugar: '§29.5.2, párrs. 1 y 2' },
    },
    {
      id: 'conversion',
      padre: null,
      nombre: '`duration_cast<…>(…)`',
      categoria: 'norma',
      queEs: 'Pasa un tiempo a otra unidad aunque se pierda algo.',
      porQue: 'Es la forma de decir que ya sabes que se van a perder decimales.',
      sinElla: 'No compila, porque de `double` a entero se puede perder información.',
      cita: { recurso: N4950, lugar: '§29.5.8' },
    },
    {
      id: 'conversion/destino',
      padre: 'conversion',
      nombre: '`milliseconds`',
      categoria: 'norma',
      queEs: 'La unidad a la que se pasa, milisegundos enteros.',
      porQue: 'Lo que sobra se tira. Salen 16, no 17.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'tipo/periodo',
      hacia: 'valor',
      explicacion: 'Dice que esos 16,7 son milisegundos.',
    },
    {
      tipo: 'controla',
      desde: 'tipo/cuenta',
      hacia: 'valor',
      explicacion: 'Decide que quepan los decimales.',
    },
    { tipo: 'alimenta', desde: 'valor', hacia: 'conversion', explicacion: 'Es el número que se convierte.' },
    {
      tipo: 'controla',
      desde: 'conversion/destino',
      hacia: 'conversion',
      explicacion: 'Decide la unidad y el tipo del resultado.',
    },
  ],
  recorridos: [
    {
      id: 'de-donde-sale-16',
      titulo: 'Por qué salen 16',
      pasos: [
        { pieza: 'valor', texto: 'La cuenta es 16,7.' },
        { pieza: 'tipo/periodo', texto: 'Son milisegundos.' },
        { pieza: 'conversion/destino', texto: 'Se piden milisegundos enteros.' },
        { pieza: 'conversion', texto: 'La unidad es la misma, y los decimales se tiran.' },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§29.5' }],
};

export default diseccion;
