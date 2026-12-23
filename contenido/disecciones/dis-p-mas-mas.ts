import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `int a = *p++;
`;

const diseccion: Diseccion = {
  id: 'dis-p-mas-mas',
  titulo: 'Un asterisco y dos signos de sumar',
  pregunta: '¿Qué se mueve, el puntero o el entero?',
  gramatica: 'cpp',
  texto,
  seLee: 'A recibe el entero al que apuntaba p, y p pasa a apuntar al siguiente.',
  tramos: {
    mas: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 13 }],
    puntero: [{ linea: 1, columna: 10, lineaFinal: 1, columnaFinal: 11 }],
    asterisco: [{ linea: 1, columna: 9, lineaFinal: 1, columnaFinal: 10 }],
    destino: [{ linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 6 }],
  },
  piezas: [
    {
      id: 'mas',
      padre: null,
      nombre: '`++`, detrás',
      categoria: 'norma',
      queEs: 'Se aplica a `p`, y `p` avanza un elemento.',
      porQue: 'Los operadores que van detrás se agarran con más fuerza que los que van delante.',
      sinElla: 'Se leería el entero y el puntero se quedaría donde estaba.',
      detalle: ['Su resultado es el `p` de antes de sumar.'],
      termino: 'efecto-secundario',
      cita: { recurso: CPP23, lugar: '§7.6.1.6, párr. 1' },
    },
    {
      id: 'puntero',
      padre: null,
      nombre: '`p`',
      categoria: 'norma',
      queEs: 'Un puntero a un `int`, que cambia.',
      porQue: 'Es lo que está más cerca del `++`.',
      detalle: ['Avanza 4 bytes, los que ocupa un `int`.'],
      termino: 'puntero',
    },
    {
      id: 'asterisco',
      padre: null,
      nombre: '`*`',
      categoria: 'norma',
      queEs: 'Sigue el puntero que le da `p++`, el de antes.',
      porQue: 'La línea es `*(p++)`.',
      detalle: ['Para que el `++` sea del entero hay que escribir `(*p)++`.'],
      cita: { recurso: CPP23, lugar: '§7.6.2.2, párr. 1' },
    },
    {
      id: 'destino',
      padre: null,
      nombre: '`a`',
      categoria: 'norma',
      queEs: 'Un `int` nuevo.',
      porQue: 'Se queda con una copia del entero. Que `p` se mueva después no le afecta.',
    },
  ],
  relaciones: [
    { tipo: 'controla', desde: 'mas', hacia: 'puntero', explicacion: 'Lo hace avanzar.' },
    {
      tipo: 'alimenta',
      desde: 'mas',
      hacia: 'asterisco',
      explicacion: 'Le da el puntero de antes de avanzar.',
    },
    { tipo: 'alimenta', desde: 'asterisco', hacia: 'destino', explicacion: 'Le da el entero que había ahí.' },
  ],
  recorridos: [
    {
      id: 'paso-a-paso',
      titulo: 'Con `p` en el primero de 10, 20, 30',
      pasos: [
        { pieza: 'puntero', texto: '`p` está en el 10.' },
        { pieza: 'mas', texto: '`p++` da ese mismo sitio, y `p` se va al 20.' },
        { pieza: 'asterisco', texto: 'Se lee lo que hay en el sitio que ha dado. Es un 10.' },
        { pieza: 'destino', texto: '`a` vale 10.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§7.6.1.6 y §7.6.2.2' }],
};

export default diseccion;
