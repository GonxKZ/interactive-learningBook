import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const SQLITE = 'sqlite-2024-documentacion-3-46-1';
const CELDA = { recurso: SQLITE, lugar: '`fileformat2.html`, §1.6' } as const;
const FILA = { recurso: SQLITE, lugar: '`fileformat2.html`, §2.1' } as const;

const texto = `3969: 18 ad 87 26 06 00 19 13 1f 00  ...&......
3979: 45 58 33 35 32 30 32 33 45        EX352023E
3988: 50 61 62 6c 6f 20 47 69 6c        Pablo Gil
`;

/** El tramo que ocupan en el volcado los `cuantos` bytes que empiezan en el `desde` de un renglón. */
const bytes = (linea: number, desde: number, cuantos: number) => {
  const columna = 7 + 3 * desde;
  return [{ linea, columna, lineaFinal: linea, columnaFinal: columna + 3 * cuantos - 1 }] as const;
};

const diseccion: Diseccion = {
  id: 'dis-una-fila-en-el-disco',
  titulo: 'Los 28 bytes de una reserva',
  pregunta: '¿Dónde pone que el pasajero se llama Pablo y que no ha pedido comida?',
  gramatica: 'txt',
  texto,
  seLee:
    'Ocupo 24 bytes y soy la fila 738 214. Mi cabecera tiene 6. No guardo el número otra vez, y detrás van tres textos, de 6, 3 y 9 bytes, y una comida que no hay. EX3520, 23E, Pablo Gil.',
  tramos: {
    celda: bytes(1, 0, 4),
    'celda/largo': bytes(1, 0, 1),
    'celda/numero': bytes(1, 1, 3),
    cabecera: bytes(1, 4, 6),
    'cabecera/largo': bytes(1, 4, 1),
    'cabecera/id': bytes(1, 5, 1),
    'cabecera/textos': bytes(1, 6, 3),
    'cabecera/comida': bytes(1, 9, 1),
    vuelo: bytes(2, 0, 6),
    asiento: bytes(2, 6, 3),
    pasajero: bytes(3, 0, 9),
  },
  piezas: [
    {
      id: 'celda',
      padre: null,
      nombre: 'Lo que necesita el árbol',
      ingles: 'cell',
      categoria: 'norma',
      queEs: 'Dos números delante de la fila.',
      porQue: 'Con ellos se busca en la hoja sin leer las filas.',
      cita: CELDA,
    },
    {
      id: 'celda/largo',
      padre: 'celda',
      nombre: 'Cuánto ocupa la fila',
      categoria: 'norma',
      queEs: '`18`, 24 bytes, contando desde la cabecera.',
      porQue:
        'Las filas no miden todas lo mismo. Si una no cabe en la página, aquí pone lo que ocupa entera, y el resto sigue en otras.',
      cita: CELDA,
    },
    {
      id: 'celda/numero',
      padre: 'celda',
      nombre: 'El número de la fila',
      ingles: 'rowid',
      categoria: 'norma',
      queEs: '`ad 87 26`, 738 214.',
      porQue: 'Es la clave de este árbol.',
      detalle: [
        'De cada byte valen siete bits, y el que sobra dice si detrás viene otro. Son 45 · 16 384 + 7 · 128 + 38.',
      ],
      cita: CELDA,
    },
    {
      id: 'cabecera',
      padre: null,
      nombre: 'La cabecera de la fila',
      ingles: 'header',
      categoria: 'norma',
      queEs: 'Lo que mide ella, y un número por columna.',
      porQue:
        'Dice de qué tipo es cada valor y cuánto ocupa. Los nombres de las columnas se guardan una sola vez, en la página 1.',
      sinElla: 'Los tres textos van seguidos, y no se sabría dónde acaba cada uno.',
      cita: FILA,
    },
    {
      id: 'cabecera/largo',
      padre: 'cabecera',
      nombre: 'Lo que mide',
      categoria: 'norma',
      queEs: '`06`, seis bytes contando este.',
      porQue: 'Los valores empiezan justo detrás.',
      sinElla: 'No se sabría cuántas columnas hay, ni dónde empieza la primera.',
      cita: FILA,
    },
    {
      id: 'cabecera/id',
      padre: 'cabecera',
      nombre: 'La columna `id`',
      categoria: 'norma',
      queEs: '`00`, nada.',
      porQue: 'La columna es el número de la fila, que ya está escrito delante.',
      cita: FILA,
    },
    {
      id: 'cabecera/textos',
      padre: 'cabecera',
      nombre: 'Las tres columnas de texto',
      categoria: 'norma',
      queEs: '`19`, `13` y `1f`, que son 25, 19 y 31.',
      porQue:
        'A partir de 13, los impares son textos. Se resta 13 y se divide entre dos, y salen 6, 3 y 9 bytes.',
      cita: FILA,
    },
    {
      id: 'cabecera/comida',
      padre: 'cabecera',
      nombre: 'La columna `comida`',
      ingles: 'NULL',
      categoria: 'norma',
      queEs: '`00`, no hay valor.',
      porQue: 'Es todo lo que ocupa. Detrás del nombre no hay nada más.',
      sinElla: 'No se distinguiría entre no haber dicho nada y haber dicho que ninguna.',
      detalle: ['Otras bases de datos juntan esto en un bit por columna.'],
      cita: FILA,
    },
    {
      id: 'vuelo',
      padre: null,
      nombre: 'El vuelo',
      categoria: 'implementacion',
      queEs: 'Las seis letras de `EX3520`, sin nada que diga dónde acaban.',
      porQue: 'Ya lo dijo la cabecera.',
      cita: FILA,
    },
    {
      id: 'asiento',
      padre: null,
      nombre: 'El asiento',
      categoria: 'implementacion',
      queEs: '`23E`.',
      porQue: 'Va detrás del vuelo porque así se escribió en `CREATE TABLE`.',
      cita: FILA,
    },
    {
      id: 'pasajero',
      padre: null,
      nombre: 'El pasajero',
      categoria: 'implementacion',
      queEs: '`Pablo Gil`.',
      porQue: 'El siguiente byte, el 3997, es ya de otra fila.',
      cita: FILA,
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'cabecera/largo',
      hacia: 'cabecera',
      explicacion: 'Dice dónde acaba, que es donde empieza el vuelo.',
    },
    {
      tipo: 'necesita',
      desde: 'cabecera/comida',
      hacia: 'cabecera/largo',
      explicacion: 'Es el último número de la cabecera, y se sabe que no hay más por lo que mide.',
    },
    {
      tipo: 'describe',
      desde: 'cabecera/textos',
      hacia: 'vuelo',
      explicacion: 'El `19` dice que mide 6 bytes.',
    },
    { tipo: 'describe', desde: 'cabecera/textos', hacia: 'asiento', explicacion: 'El `13` dice que mide 3.' },
    {
      tipo: 'describe',
      desde: 'cabecera/textos',
      hacia: 'pasajero',
      explicacion: 'El `1f` dice que mide 9.',
    },
    {
      tipo: 'equivale',
      desde: 'cabecera/id',
      hacia: 'celda/numero',
      explicacion: 'El valor de la columna es el número de la fila, y se guarda una sola vez.',
    },
    {
      tipo: 'describe',
      desde: 'celda/largo',
      hacia: 'cabecera',
      explicacion: 'Cuenta la cabecera y los valores.',
    },
  ],
  recorridos: [
    {
      id: 'leer-la-comida',
      titulo: 'Qué ha pedido de comer',
      pasos: [
        { pieza: 'celda/numero', texto: 'Es la fila que se buscaba.' },
        { pieza: 'cabecera/largo', texto: 'La cabecera tiene seis bytes. Quedan cinco, uno por columna.' },
        { pieza: 'cabecera/comida', texto: 'La quinta columna lleva un cero. No ha pedido nada.' },
      ],
    },
    {
      id: 'leer-el-nombre',
      titulo: 'Cómo se llama',
      pasos: [
        { pieza: 'cabecera/textos', texto: 'Los de delante miden 6 y 3 bytes. Hay que saltarse 9.' },
        { pieza: 'vuelo', texto: 'Seis.' },
        { pieza: 'asiento', texto: 'Y tres.' },
        { pieza: 'pasajero', texto: 'Aquí empieza, y mide 9.' },
      ],
    },
  ],
  fuentes: [CELDA, FILA],
};

export default diseccion;
