import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `int* m[2][3];
`;

const diseccion: Diseccion = {
  id: 'dis-espiral-falla',
  titulo: 'Dos corchetes seguidos',
  pregunta: '¿Qué hay que leer después de `[2]`?',
  gramatica: 'cpp',
  texto,
  seLee: 'M es un array de dos arrays de tres punteros a int.',
  tramos: {
    base: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 4 }],
    asterisco: [{ linea: 1, columna: 4, lineaFinal: 1, columnaFinal: 5 }],
    nombre: [{ linea: 1, columna: 6, lineaFinal: 1, columnaFinal: 7 }],
    dos: [{ linea: 1, columna: 7, lineaFinal: 1, columnaFinal: 10 }],
    tres: [{ linea: 1, columna: 10, lineaFinal: 1, columnaFinal: 13 }],
  },
  piezas: [
    {
      id: 'base',
      padre: null,
      nombre: '`int`',
      categoria: 'norma',
      queEs: 'Lo que hay detrás de cada uno de los seis punteros.',
      porQue: 'Se lee el último, como siempre.',
      termino: 'especificador-de-declaracion',
    },
    {
      id: 'asterisco',
      padre: null,
      nombre: 'El asterisco',
      categoria: 'norma',
      queEs: 'Se lee el tercero, cuando a la derecha ya no queda nada.',
      porQue: 'La espiral lo lee el segundo, y ahí se equivoca.',
      sinElla: 'Serían seis `int`.',
      cita: { recurso: N4950, lugar: '§9.3.4.2, párr. 1' },
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`m`',
      categoria: 'norma',
      queEs: 'Por aquí se empieza.',
      porQue: 'A su derecha hay dos sufijos, y hay que leerlos los dos.',
    },
    {
      id: 'dos',
      padre: null,
      nombre: '`[2]`',
      categoria: 'norma',
      queEs: '`m` es un array de dos.',
      porQue: 'Es el sufijo pegado al nombre.',
      sinElla: 'Quedaría un array de tres punteros.',
      cita: { recurso: N4950, lugar: '§9.3.4.5, párr. 1' },
    },
    {
      id: 'tres',
      padre: null,
      nombre: '`[3]`',
      categoria: 'norma',
      queEs: 'Cada una de las dos cosas es un array de tres.',
      porQue: 'Sigue siendo la derecha. No se cambia de lado mientras quede algo.',
      sinElla: 'Quedaría un array de dos punteros.',
      cita: { recurso: N4950, lugar: '§9.3.4.5, párr. 1' },
    },
  ],
  relaciones: [
    { tipo: 'precede', desde: 'dos', hacia: 'tres', explicacion: 'De dentro afuera, por el mismo lado.' },
    {
      tipo: 'precede',
      desde: 'tres',
      hacia: 'asterisco',
      explicacion: 'Se cambia de lado cuando no queda nada a la derecha.',
    },
    {
      tipo: 'compite',
      desde: 'asterisco',
      hacia: 'tres',
      explicacion: 'La espiral se lo salta y lee antes el asterisco.',
    },
    { tipo: 'describe', desde: 'dos', hacia: 'nombre', explicacion: 'Dice qué es `m`.' },
    { tipo: 'describe', desde: 'asterisco', hacia: 'base', explicacion: 'Señala a uno de estos.' },
  ],
  recorridos: [
    {
      id: 'como-es',
      titulo: 'Como lo lee el compilador',
      pasos: [
        { pieza: 'nombre', texto: '`m` es…' },
        { pieza: 'dos', texto: '…un array de dos…' },
        { pieza: 'tres', texto: '…arrays de tres…' },
        { pieza: 'asterisco', texto: '…punteros a…' },
        { pieza: 'base', texto: '…`int`. Seis punteros, 48 bytes en x86-64.' },
      ],
    },
    {
      id: 'espiral',
      titulo: 'Como lo lee la espiral',
      pasos: [
        { pieza: 'nombre', texto: '`m` es…' },
        { pieza: 'dos', texto: '…un array de dos…' },
        { pieza: 'asterisco', texto: '…punteros a… Aquí ha cambiado de lado antes de tiempo.' },
        { pieza: 'tres', texto: '…arrays de tres…' },
        { pieza: 'base', texto: '…`int`. Serían dos punteros, 16 bytes.' },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§9.3.4.5' }],
};

export default diseccion;
