import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const ELF = '06-1998-elf64-object-file-format-v1-5';
const PSABI = 'system-v-2025-amd64-psabi';

const texto = `00000250: 7b 00 00 00 00 00 00 00 04 00 00 00 08 00 00 00  {...............
00000260: fc ff ff ff ff ff ff ff                          ........
`;

/** El tramo que ocupan, en el volcado, los `cuantos` bytes que empiezan en `desde`. No cruza de línea. */
const bytes = (desde: number, cuantos: number) => {
  const linea = Math.floor(desde / 16) + 1;
  const columna = 11 + 3 * (desde % 16);
  return [{ linea, columna, lineaFinal: linea, columnaFinal: columna + 3 * cuantos - 1 }] as const;
};

const diseccion: Diseccion = {
  id: 'dis-nota-de-relocalizacion',
  titulo: 'La nota del salto a `hypotf`',
  pregunta: '¿Qué le dice el compilador al enlazador con estos 24 bytes?',
  gramatica: 'txt',
  texto,
  seLee:
    'En el byte 123 del código hay un hueco de cuatro. Rellénalo con la distancia hasta el símbolo 8, que es hypotf, pasando por una parada si hace falta, y réstale 4.',
  tramos: {
    posicion: bytes(0, 8),
    informacion: bytes(8, 8),
    'informacion/clase': bytes(8, 4),
    'informacion/simbolo': bytes(12, 4),
    sumando: bytes(16, 8),
  },
  piezas: [
    {
      id: 'posicion',
      padre: null,
      nombre: 'Dónde está el hueco',
      ingles: 'r_offset',
      categoria: 'norma',
      queEs: '`7b`, contado desde el principio de `.text`.',
      porQue: 'El salto empieza en el byte `7a` y su primer byte es `e9`. El hueco va detrás.',
      sinElla: 'El enlazador tendría que desmontar las instrucciones para encontrar los huecos.',
      detalle: ['La P de la cuenta es esto más la dirección en que quede `.text`.'],
      cita: { recurso: ELF, lugar: '§7, p. 11' },
    },
    {
      id: 'informacion',
      padre: null,
      nombre: 'Qué hacer y con quién',
      ingles: 'r_info',
      categoria: 'norma',
      queEs: 'Un número de 64 bits que lleva dos de 32.',
      porQue: 'Con el byte pequeño delante, la mitad baja va primero. Por eso la clase sale antes.',
      cita: { recurso: ELF, lugar: '§7, p. 11' },
    },
    {
      id: 'informacion/clase',
      padre: 'informacion',
      nombre: 'La clase',
      ingles: 'relocation type',
      categoria: 'abi',
      queEs: '4, `R_X86_64_PLT32`. Se calcula L + A − P y se escribe en 4 bytes.',
      porQue:
        'Cada procesador tiene sus instrucciones y sus huecos, así que cada uno tiene su lista de clases.',
      sinElla: 'No se sabría si hay que escribir una distancia o una dirección, ni cuántos bytes.',
      cita: { recurso: PSABI, lugar: 'tabla 4.9, p. 74' },
    },
    {
      id: 'informacion/simbolo',
      padre: 'informacion',
      nombre: 'El símbolo',
      ingles: 'symbol index',
      categoria: 'norma',
      queEs: '8, la entrada de `hypotf` en la tabla de símbolos.',
      porQue: 'El nombre se escribe una vez aunque haya cien llamadas.',
      sinElla: 'Habría un hueco que rellenar y nada que poner en él.',
      termino: 'simbolo',
      cita: { recurso: ELF, lugar: '§7, p. 11' },
    },
    {
      id: 'sumando',
      padre: null,
      nombre: 'El sumando',
      ingles: 'r_addend',
      categoria: 'norma',
      queEs: '−4, escrito con 64 bits y con signo.',
      porQue: 'La distancia se cuenta desde la instrucción siguiente, que está 4 bytes más allá del hueco.',
      sinElla: 'El salto caería 4 bytes más allá del principio de `hypotf`.',
      detalle: ['En otras notas sirve para llegar al medio de algo, como un campo de una variable global.'],
      termino: 'complemento-a-dos',
      cita: { recurso: ELF, lugar: '§7, p. 11 y 12' },
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'informacion/clase',
      hacia: 'posicion',
      explicacion: 'Dice cuántos bytes hay que escribir a partir de ahí.',
    },
    {
      tipo: 'controla',
      desde: 'informacion/clase',
      hacia: 'informacion/simbolo',
      explicacion: 'Permite llegar a `hypotf` por una parada, si está en una biblioteca.',
    },
    {
      tipo: 'alimenta',
      desde: 'informacion/simbolo',
      hacia: 'sumando',
      explicacion: 'Su dirección es la primera parte de la cuenta, y a ella se le suma esto.',
    },
    {
      tipo: 'compite',
      desde: 'posicion',
      hacia: 'sumando',
      explicacion:
        'La cuenta se hace desde el hueco y el procesador la hace desde la instrucción siguiente. El −4 es la diferencia.',
    },
  ],
  recorridos: [
    {
      id: 'rellenar-el-hueco',
      titulo: 'De la nota a los cuatro bytes',
      pasos: [
        { pieza: 'informacion/simbolo', texto: 'Hay que ir a `hypotf`, que tiene su parada en `1040`.' },
        { pieza: 'sumando', texto: 'Se le restan 4 y queda `103c`.' },
        { pieza: 'posicion', texto: 'El hueco ha quedado en `12b0 + 7b`, que es `132b`. Se resta también.' },
        { pieza: 'informacion/clase', texto: 'Sale −751, y se escribe en 4 bytes, `11 fd ff ff`.' },
      ],
    },
  ],
  fuentes: [
    { recurso: ELF, lugar: '§7, p. 11 y 12' },
    { recurso: PSABI, lugar: '§4.4.1, p. 72 a 74' },
  ],
};

export default diseccion;
