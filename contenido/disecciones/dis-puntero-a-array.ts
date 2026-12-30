import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `int (*b)[3] = &fila;
`;

const diseccion: Diseccion = {
  id: 'dis-puntero-a-array',
  titulo: 'Con paréntesis gana lo de dentro',
  pregunta: '¿Qué cambian los paréntesis?',
  gramatica: 'cpp',
  texto,
  seLee: 'B es un puntero a un array de tres int, y empieza señalando a fila.',
  tramos: {
    base: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 4 }],
    parentesis: [
      { linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 6 },
      { linea: 1, columna: 8, lineaFinal: 1, columnaFinal: 9 },
    ],
    asterisco: [{ linea: 1, columna: 6, lineaFinal: 1, columnaFinal: 7 }],
    nombre: [{ linea: 1, columna: 7, lineaFinal: 1, columnaFinal: 8 }],
    corchetes: [{ linea: 1, columna: 9, lineaFinal: 1, columnaFinal: 12 }],
    valor: [{ linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 20 }],
  },
  piezas: [
    {
      id: 'base',
      padre: null,
      nombre: '`int`',
      categoria: 'norma',
      queEs: 'Lo que guarda cada casilla del array que hay al otro lado.',
      porQue: 'Es lo que sale al escribir `(*b)[2]`.',
      termino: 'especificador-de-declaracion',
    },
    {
      id: 'parentesis',
      padre: null,
      nombre: 'Los paréntesis',
      categoria: 'norma',
      queEs: 'Encierran el asterisco con el nombre para que se lean antes que los corchetes.',
      porQue: 'Aquí agrupan, igual que en `(2 + 3) * 4`.',
      sinElla: 'Los corchetes llegarían antes, y sería un array de tres punteros.',
      cita: { recurso: N4950, lugar: '§9.3.4.1, párr. 8' },
    },
    {
      id: 'asterisco',
      padre: null,
      nombre: 'El asterisco',
      categoria: 'norma',
      queEs: 'Se lee el primero. `b` es un puntero.',
      porQue: 'Es lo único que hay con el nombre dentro de los paréntesis.',
      sinElla: '`int (b)[3]` es un array de tres `int`, con unos paréntesis que sobran.',
      cita: { recurso: N4950, lugar: '§9.3.4.2, párr. 1' },
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`b`',
      categoria: 'norma',
      queEs: 'Por aquí se empieza.',
      porQue: 'A su derecha hay un paréntesis que cierra, así que toca mirar a la izquierda.',
    },
    {
      id: 'corchetes',
      padre: null,
      nombre: 'Los corchetes',
      categoria: 'norma',
      queEs: 'Se leen al salir de los paréntesis. Dicen a qué señala `b`.',
      porQue: 'Señala al array entero, así que `b + 1` avanza doce bytes.',
      sinElla: '`b` sería un puntero a un solo `int`.',
      cita: { recurso: N4950, lugar: '§9.3.4.5, párr. 1' },
    },
    {
      id: 'valor',
      padre: null,
      nombre: '`&fila`',
      categoria: 'norma',
      queEs: 'La dirección del array entero.',
      porQue: '`fila` a secas se convierte en la dirección de su primer `int`, y ese es otro tipo.',
    },
  ],
  relaciones: [
    { tipo: 'controla', desde: 'parentesis', hacia: 'asterisco', explicacion: 'Le dan el primer turno.' },
    {
      tipo: 'precede',
      desde: 'asterisco',
      hacia: 'corchetes',
      explicacion: 'Primero es un puntero, y después se dice a qué.',
    },
    { tipo: 'describe', desde: 'asterisco', hacia: 'nombre', explicacion: 'Dice qué es `b`.' },
    { tipo: 'describe', desde: 'corchetes', hacia: 'base', explicacion: 'Tres de estos.' },
    {
      tipo: 'apunta',
      desde: 'valor',
      hacia: 'corchetes',
      explicacion: 'Su tipo también es «puntero a un array de tres `int`».',
    },
  ],
  recorridos: [
    {
      id: 'leer',
      titulo: 'En el orden en que se lee',
      pasos: [
        { pieza: 'nombre', texto: '`b` es…' },
        { pieza: 'asterisco', texto: '…un puntero a…' },
        { pieza: 'corchetes', texto: '…un array de tres…' },
        { pieza: 'base', texto: '…`int`.' },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§9.3.4.1, párr. 8, §9.3.4.2 y §9.3.4.5' }],
};

export default diseccion;
