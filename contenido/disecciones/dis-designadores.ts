import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `struct Ajustes { int ancho = 1280; int alto = 720; bool completa; };
Ajustes a{.ancho = 800, .completa = true};
`;

const diseccion: Diseccion = {
  id: 'dis-designadores',
  titulo: 'Decir a qué miembro va cada valor',
  pregunta: '¿Qué pasa con el que no se nombra?',
  gramatica: 'cpp',
  texto,
  seLee: 'A es unos Ajustes con ancho 800 y completa verdadero. Alto se queda en 720.',
  tramos: {
    clase: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 15 }],
    alto: [{ linea: 1, columna: 36, lineaFinal: 1, columnaFinal: 51 }],
    ancho: [{ linea: 2, columna: 11, lineaFinal: 2, columnaFinal: 23 }],
    completa: [{ linea: 2, columna: 25, lineaFinal: 2, columnaFinal: 41 }],
  },
  piezas: [
    {
      id: 'clase',
      padre: null,
      nombre: '`Ajustes`',
      categoria: 'norma',
      queEs: 'Un agregado. No tiene constructores ni nada privado.',
      porQue: 'Solo así se le pueden dar valores por el nombre de sus miembros.',
      sinElla: 'No habría miembros que nombrar.',
      termino: 'agregado',
      cita: { recurso: CPP23, lugar: '§9.4.2, párr. 1' },
    },
    {
      id: 'alto',
      padre: null,
      nombre: '`alto = 720`',
      categoria: 'norma',
      queEs: 'Un miembro con un valor por si nadie dice otro.',
      porQue: 'En la segunda línea no se nombra, y se queda con él.',
      detalle: ['Sin el `= 720` valdría 0.'],
      cita: { recurso: CPP23, lugar: '§9.4.2, párr. 5' },
    },
    {
      id: 'ancho',
      padre: null,
      nombre: '`.ancho = 800`',
      categoria: 'norma',
      queEs: 'Un *designador*. Un punto, el nombre del miembro y su valor.',
      porQue: 'Quien lo lee no tiene que ir a mirar en qué orden están declarados.',
      detalle: ['El 1280 no se llega a usar.'],
      cita: { recurso: CPP23, lugar: '§9.4.2, párr. 3.1' },
    },
    {
      id: 'completa',
      padre: null,
      nombre: '`.completa = true`',
      categoria: 'norma',
      queEs: 'Otro designador, que se ha saltado uno.',
      porQue: 'Se pueden saltar miembros, y no cambiarlos de orden.',
      sinElla: '`completa` sería falso.',
      detalle: ['`{.completa = true, .ancho = 800}` es un error en C++ y vale en C.'],
      cita: { recurso: CPP23, lugar: '§9.4.5, párr. 3.1' },
    },
  ],
  relaciones: [
    { tipo: 'posee', desde: 'clase', hacia: 'alto', explicacion: 'Es uno de sus tres miembros.' },
    {
      tipo: 'necesita',
      desde: 'ancho',
      hacia: 'clase',
      explicacion: 'El nombre tiene que ser el de un miembro suyo.',
    },
    {
      tipo: 'precede',
      desde: 'ancho',
      hacia: 'completa',
      explicacion: 'Van en el orden en que están declarados.',
    },
  ],
  recorridos: [
    {
      id: 'de-uno-en-uno',
      titulo: 'Un miembro detrás de otro',
      pasos: [
        { pieza: 'clase', texto: 'Se recorren los miembros como están declarados.' },
        { pieza: 'ancho', texto: 'El primero tiene un 800.' },
        { pieza: 'alto', texto: 'El segundo no se ha nombrado. Se queda con su 720.' },
        { pieza: 'completa', texto: 'El tercero tiene su valor.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§9.4.2 y §9.4.5' }],
};

export default diseccion;
