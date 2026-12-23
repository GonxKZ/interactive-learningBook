import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `int* a[3]{&uno, &dos, &tres};
`;

const diseccion: Diseccion = {
  id: 'dis-array-de-punteros',
  titulo: 'Sin paréntesis gana lo de la derecha',
  pregunta: '¿Qué se lee antes, el asterisco o los corchetes?',
  gramatica: 'cpp',
  texto,
  seLee: 'A es un array de tres punteros a int, que empiezan señalando a uno, a dos y a tres.',
  tramos: {
    base: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 4 }],
    asterisco: [{ linea: 1, columna: 4, lineaFinal: 1, columnaFinal: 5 }],
    nombre: [{ linea: 1, columna: 6, lineaFinal: 1, columnaFinal: 7 }],
    corchetes: [{ linea: 1, columna: 7, lineaFinal: 1, columnaFinal: 10 }],
    valores: [{ linea: 1, columna: 10, lineaFinal: 1, columnaFinal: 29 }],
  },
  piezas: [
    {
      id: 'base',
      padre: null,
      nombre: '`int`',
      categoria: 'norma',
      queEs: 'Lo que hay al final de todo, detrás de cada puntero.',
      porQue: 'Es lo que sale al escribir `*a[2]`.',
      termino: 'especificador-de-declaracion',
    },
    {
      id: 'asterisco',
      padre: null,
      nombre: 'El asterisco',
      categoria: 'norma',
      queEs: 'Se lee el segundo. Dice qué guarda cada casilla.',
      porQue: 'Está a la izquierda del nombre, y la derecha va primero.',
      sinElla: 'Sería un array de tres `int`.',
      cita: { recurso: N4950, lugar: '§9.3.4.2, párr. 1' },
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`a`',
      categoria: 'norma',
      queEs: 'Por aquí se empieza.',
      porQue: 'Es la única palabra de la línea que no se conocía.',
    },
    {
      id: 'corchetes',
      padre: null,
      nombre: 'Los corchetes',
      categoria: 'norma',
      queEs: 'Se leen los primeros. `a` es un array de tres.',
      porQue: 'Van pegados al nombre por la derecha, y en la gramática se juntan antes que el asterisco.',
      sinElla: '`a` sería un solo puntero.',
      cita: { recurso: N4950, lugar: '§9.3.4.5, párr. 1' },
    },
    {
      id: 'valores',
      padre: null,
      nombre: 'Los tres valores',
      categoria: 'norma',
      queEs: 'Uno para cada casilla. Son direcciones, porque cada casilla es un puntero.',
      porQue: 'No forman parte del declarador. Si hay dudas sobre el tipo, son una buena pista.',
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'corchetes',
      hacia: 'asterisco',
      explicacion: 'Primero se sabe que es un array y luego de qué.',
    },
    { tipo: 'describe', desde: 'corchetes', hacia: 'nombre', explicacion: 'Dicen qué es `a`.' },
    { tipo: 'describe', desde: 'asterisco', hacia: 'base', explicacion: 'Es un puntero a esto.' },
    {
      tipo: 'necesita',
      desde: 'valores',
      hacia: 'corchetes',
      explicacion: 'Hay tres porque los corchetes dicen tres.',
    },
  ],
  recorridos: [
    {
      id: 'leer',
      titulo: 'En el orden en que se lee',
      pasos: [
        { pieza: 'nombre', texto: '`a` es…' },
        { pieza: 'corchetes', texto: '…un array de tres…' },
        { pieza: 'asterisco', texto: '…punteros a…' },
        { pieza: 'base', texto: '…`int`.' },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§9.3.4.2 y §9.3.4.5' }],
};

export default diseccion;
