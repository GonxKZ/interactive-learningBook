import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `int notas[3]{4, 6, 8};
int (&tres)[3] = notas;
`;

const diseccion: Diseccion = {
  id: 'dis-referencia-a-array',
  titulo: 'Una referencia a un array entero',
  pregunta: '¿Por qué hacen falta los paréntesis, y qué se conserva?',
  gramatica: 'cpp',
  texto,
  seLee: 'Tres es una referencia a un array de tres int.',
  tramos: {
    array: [{ linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 13 }],
    base: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 4 }],
    grupo: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 12 }],
    'grupo/ampersand': [{ linea: 2, columna: 6, lineaFinal: 2, columnaFinal: 7 }],
    'grupo/nombre': [{ linea: 2, columna: 7, lineaFinal: 2, columnaFinal: 11 }],
    tamano: [{ linea: 2, columna: 12, lineaFinal: 2, columnaFinal: 15 }],
    valor: [{ linea: 2, columna: 18, lineaFinal: 2, columnaFinal: 23 }],
  },
  piezas: [
    {
      id: 'array',
      padre: null,
      nombre: '`notas[3]`',
      categoria: 'norma',
      queEs: 'Un array de tres enteros.',
      porQue: 'Es el objeto al que se va a dar otro nombre.',
      sinElla: 'La referencia no tendría a qué ligarse, y no se puede dejar sin nada.',
      termino: 'array',
    },
    {
      id: 'base',
      padre: null,
      nombre: '`int`',
      categoria: 'norma',
      queEs: 'De qué son los elementos. Se lee el último.',
      porQue: 'Es el tipo base.',
      termino: 'especificador-de-declaracion',
    },
    {
      id: 'grupo',
      padre: null,
      nombre: 'Los paréntesis',
      categoria: 'norma',
      queEs: 'Juntan el `&` con el nombre.',
      porQue: 'Los corchetes se agarran al nombre antes que el `&`.',
      sinElla: '`int &tres[3]` sería un array de tres referencias, y eso no existe.',
      capitulo: 'declaradores',
      cita: { recurso: N4950, lugar: '§9.3.4.3, párr. 5' },
    },
    {
      id: 'grupo/ampersand',
      padre: 'grupo',
      nombre: '`&`',
      categoria: 'norma',
      queEs: 'Una referencia a…',
      porQue: 'Delante de un nombre que se declara, el `&` es parte del tipo.',
      sinElla: '`int (tres)[3]` sería otro array, y no se puede inicializar con `notas`.',
      termino: 'referencia',
    },
    {
      id: 'grupo/nombre',
      padre: 'grupo',
      nombre: '`tres`',
      categoria: 'norma',
      queEs: 'Otro nombre para el array entero.',
      porQue: '`tres[0]` y `notas[0]` son el mismo entero.',
    },
    {
      id: 'tamano',
      padre: null,
      nombre: '`[3]`',
      categoria: 'norma',
      queEs: 'El tamaño, que es parte del tipo.',
      porQue: 'Con un array de cuatro no compilaría. Un puntero aceptaría cualquiera.',
      sinElla: '`int (&tres)` es una referencia a un solo `int`.',
    },
    {
      id: 'valor',
      padre: null,
      nombre: '`= notas`',
      categoria: 'norma',
      queEs: 'A qué objeto se liga.',
      porQue: 'Aquí `notas` no se convierte en un puntero, porque lo que se pide es el array.',
      sinElla: 'No compila. Una referencia tiene que nacer ligada a algo.',
      cita: { recurso: N4950, lugar: '§9.4.4, párr. 2' },
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'grupo/nombre',
      hacia: 'valor',
      explicacion: 'Se liga aquí y ya no se puede cambiar.',
    },
    { tipo: 'apunta', desde: 'valor', hacia: 'array', explicacion: 'Es el array de la línea de arriba.' },
    {
      tipo: 'precede',
      desde: 'grupo/ampersand',
      hacia: 'tamano',
      explicacion: 'Al salir del grupo, la derecha.',
    },
    { tipo: 'precede', desde: 'tamano', hacia: 'base', explicacion: 'Y al final, el tipo base.' },
  ],
  recorridos: [
    {
      id: 'leer',
      titulo: 'Leerlo desde el nombre',
      pasos: [
        { pieza: 'grupo/nombre', texto: '`tres` es…' },
        { pieza: 'grupo/ampersand', texto: '…una referencia a…' },
        { pieza: 'tamano', texto: '…un array de tres…' },
        { pieza: 'base', texto: '…`int`.' },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§9.3.4.3 y §9.4.4' }],
};

export default diseccion;
