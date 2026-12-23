import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';
const AUTO = '08-spec-2026-eel-dcl-spec-auto';

const texto = `int datos[3]{4, 6, 8};
auto& b = datos;
`;

const diseccion: Diseccion = {
  id: 'dis-auto-ref-a-array',
  titulo: '`auto` con un `&` y un array',
  pregunta: '¿Por qué esta línea se acuerda del 3 y sin el `&` se olvida?',
  gramatica: 'cpp',
  texto,
  seLee: 'B es una referencia a lo que sea datos, que es un array de tres int.',
  tramos: {
    array: [{ linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 13 }],
    auto: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 5 }],
    ampersand: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 6 }],
    nombre: [{ linea: 2, columna: 7, lineaFinal: 2, columnaFinal: 8 }],
    valor: [{ linea: 2, columna: 11, lineaFinal: 2, columnaFinal: 16 }],
  },
  piezas: [
    {
      id: 'array',
      padre: null,
      nombre: '`datos[3]`',
      categoria: 'norma',
      queEs: 'Un array de tres enteros.',
      porQue: 'Es el valor inicial de la línea de abajo, y de él sale el tipo.',
      sinElla: 'No habría de dónde deducir nada.',
      termino: 'array',
    },
    {
      id: 'auto',
      padre: null,
      nombre: '`auto`',
      categoria: 'norma',
      queEs: 'El hueco. Aquí vale `int[3]`.',
      porQue: 'El compilador lo rellena con lo que falta para que el patrón encaje con `datos`.',
      sinElla: 'Habría que escribir `int (&b)[3]`, con sus paréntesis y su 3.',
      termino: 'especificador-auto',
      cita: { recurso: AUTO, lugar: 'dcl.type.auto.deduct, párr. 3' },
    },
    {
      id: 'ampersand',
      padre: null,
      nombre: '`&`',
      categoria: 'norma',
      queEs: 'El patrón. `b` es una referencia.',
      porQue: 'Una referencia se liga al array entero, así que no hace falta convertirlo en nada.',
      sinElla:
        '`auto b = datos;` da un `int*`. Un array no se copia así, y lo que llega es la dirección del primer elemento.',
      termino: 'referencia',
      cita: { recurso: N4950, lugar: '§13.10.3.2, párr. 2' },
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`b`',
      categoria: 'norma',
      queEs: 'Otro nombre para los tres enteros. Su tipo es `int (&)[3]`.',
      porQue: '`sizeof(b)` da 12, y se puede recorrer con `for (int n : b)`.',
    },
    {
      id: 'valor',
      padre: null,
      nombre: '`= datos`',
      categoria: 'norma',
      queEs: 'El valor inicial.',
      porQue: '`auto` solo mira aquí. No mira lo que se haga después con `b`.',
      sinElla: 'No compila, porque no hay de dónde sacar el tipo.',
      cita: { recurso: AUTO, lugar: 'dcl.spec.auto.general, párr. 5' },
    },
  ],
  relaciones: [
    { tipo: 'apunta', desde: 'valor', hacia: 'array', explicacion: 'Es el array de la línea de arriba.' },
    {
      tipo: 'alimenta',
      desde: 'valor',
      hacia: 'auto',
      explicacion: 'De su tipo sale lo que va en el hueco.',
    },
    {
      tipo: 'protege',
      desde: 'ampersand',
      hacia: 'array',
      explicacion: 'Con él, el array llega entero, con su tamaño.',
    },
    {
      tipo: 'necesita',
      desde: 'auto',
      hacia: 'valor',
      explicacion: 'Sin un valor inicial no hay nada que deducir.',
    },
    {
      tipo: 'necesita',
      desde: 'nombre',
      hacia: 'ampersand',
      explicacion: 'Por él es otro nombre y no una variable nueva.',
    },
  ],
  recorridos: [
    {
      id: 'deducir',
      titulo: 'Cómo se deduce',
      pasos: [
        { pieza: 'valor', texto: '`datos` es un `int[3]`.' },
        { pieza: 'ampersand', texto: 'El patrón es una referencia a algo.' },
        { pieza: 'auto', texto: 'Ese algo es `int[3]`.' },
        { pieza: 'nombre', texto: '`b` es un `int (&)[3]`.' },
      ],
    },
  ],
  fuentes: [
    { recurso: AUTO, lugar: 'dcl.type.auto.deduct' },
    { recurso: N4950, lugar: '§13.10.3.2' },
  ],
};

export default diseccion;
