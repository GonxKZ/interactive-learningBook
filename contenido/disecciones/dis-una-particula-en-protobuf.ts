import type { Diseccion } from '#dominio/anatomia/diseccion.ts';
import type { Tramo } from '#dominio/evidencia/evidencia.ts';

const PB = (lugar: string) => ({ recurso: '16_esp_2026_protobuf_binary_wire_encoding', lugar });

const POR_LINEA = 12;

/** Los bytes que escribe el paso `proto` del ejemplo `formatos`. */
const texto = `08 07 15 00 00 c0 3f 1d 00 00 10 c0
25 00 00 00 3f 35 00 80 ff ff 38 ac
02
`;

/** Dónde están esos bytes en el volcado: un tramo por cada línea que tocan. */
const bytes = (desde: number, cuantos: number): readonly [Tramo, ...Tramo[]] => {
  const columna = desde % POR_LINEA;
  const aqui = Math.min(cuantos, POR_LINEA - columna);
  const linea = Math.floor(desde / POR_LINEA) + 1;
  const tramo = {
    linea,
    columna: 1 + 3 * columna,
    lineaFinal: linea,
    columnaFinal: 3 * (columna + aqui),
  };
  return aqui < cuantos ? [tramo, ...bytes(desde + aqui, cuantos - aqui)] : [tramo];
};

const diseccion: Diseccion = {
  id: 'dis-una-particula-en-protobuf',
  titulo: 'Una partícula escrita con Protobuf',
  pregunta: '¿Qué dice cada uno de los 25 bytes, y cuál de los siete campos no está?',
  gramatica: 'txt',
  texto,
  seLee:
    'El campo 1 es un varint y vale 7. El 2 son cuatro bytes, 1,5. El 3, otros cuatro, −2,25. El 4, 0,5. El 6 son cuatro bytes, que aquí son un color. El 7 es un varint, y vale 300.',
  tramos: {
    id: bytes(0, 2),
    'id/etiqueta': bytes(0, 1),
    'id/valor': bytes(1, 1),
    x: bytes(2, 5),
    'x/etiqueta': bytes(2, 1),
    'x/valor': bytes(3, 4),
    y: bytes(7, 5),
    vx: bytes(12, 5),
    color: bytes(17, 5),
    edad: bytes(22, 3),
    'edad/etiqueta': bytes(22, 1),
    'edad/primero': bytes(23, 1),
    'edad/segundo': bytes(24, 1),
  },
  piezas: [
    {
      id: 'id',
      padre: null,
      nombre: 'El campo 1',
      categoria: 'norma',
      queEs: 'Dos bytes, la etiqueta y el valor.',
      porQue: 'Todos los campos van así, uno detrás de otro. Un mensaje no lleva nada más.',
      cita: PB('«Message Structure»'),
    },
    {
      id: 'id/etiqueta',
      padre: 'id',
      nombre: 'La etiqueta',
      ingles: 'tag',
      categoria: 'norma',
      queEs: '08 es `1000` en binario. Los tres últimos bits son el tipo, 0, y lo que queda, el campo, 1.',
      porQue:
        'Quien lee sabe con ella qué campo es y dónde acaba. El nombre `id` no viaja, solo está en el esquema.',
      sinElla: 'Habría que mandar siempre todos los campos y en el mismo orden.',
      termino: 'tipo-de-cable',
      cita: PB('«Message Structure»'),
    },
    {
      id: 'id/valor',
      padre: 'id',
      nombre: 'El valor',
      categoria: 'norma',
      queEs: 'Un varint de un byte. Vale 7.',
      porQue: 'En la memoria de C ocupa cuatro bytes, y tres son ceros.',
      termino: 'varint',
      cita: PB('«Base 128 Varints»'),
    },
    {
      id: 'x',
      padre: null,
      nombre: 'El campo 2',
      categoria: 'norma',
      queEs: 'La x, en cinco bytes.',
      porQue: 'Con números de coma flotante no se ahorra nada. Cuatro son el número y otro la etiqueta.',
      cita: PB('«Non-varint Numbers»'),
    },
    {
      id: 'x/etiqueta',
      padre: 'x',
      nombre: 'Su etiqueta',
      categoria: 'norma',
      queEs: '15 es `10101` en binario. El tipo es 5, que son 4 bytes, y el campo, 2.',
      porQue: 'Un programa que no conozca el campo 2 sabe que tiene que saltar cuatro bytes.',
      termino: 'tipo-de-cable',
      cita: PB('«Message Structure»'),
    },
    {
      id: 'x/valor',
      padre: 'x',
      nombre: 'Los cuatro bytes de 1,5',
      categoria: 'norma',
      queEs: 'Un float de 32 bits con el byte de menos peso delante. Son los mismos que en la memoria.',
      porQue: 'Un float tiene los bits que importan arriba, así que como varint saldría más largo.',
      cita: PB('«Non-varint Numbers»'),
    },
    {
      id: 'y',
      padre: null,
      nombre: 'El campo 3',
      categoria: 'norma',
      queEs: 'La y, −2,25. El signo es el primer bit del último byte, c0.',
      porQue: 'En un float el negativo no ocupa más. Eso pasa con los enteros.',
    },
    {
      id: 'vx',
      padre: null,
      nombre: 'El campo 4',
      categoria: 'norma',
      queEs: 'La velocidad en x, 0,5.',
      porQue: 'Detrás tendría que ir el campo 5, la velocidad en y, y no está.',
      detalle: [
        'Vale cero, y lo que vale cero no se escribe si el campo se declara sin más, como aquí. Quien lee pone el cero.',
        'Por eso, con estos bytes, no se puede saber si alguien dijo que vale cero o si no dijo nada.',
      ],
      cita: PB('«Missing Elements»'),
    },
    {
      id: 'color',
      padre: null,
      nombre: 'El campo 6',
      categoria: 'implementacion',
      queEs: 'El color, declarado como `fixed32`. Cuatro bytes, siempre.',
      porQue:
        'Un color opaco tiene el primer byte a ff y es un número enorme. Como varint ocuparía cinco bytes más la etiqueta.',
    },
    {
      id: 'edad',
      padre: null,
      nombre: 'El campo 7',
      categoria: 'norma',
      queEs: 'La edad, 300, en tres bytes.',
      porQue: 'No cabe en siete bits, así que el varint tiene dos.',
      termino: 'varint',
      cita: PB('«Base 128 Varints»'),
    },
    {
      id: 'edad/etiqueta',
      padre: 'edad',
      nombre: 'Su etiqueta',
      categoria: 'norma',
      queEs: '38 es `111000` en binario. Campo 7, tipo 0.',
      porQue: 'A partir del campo 16 la etiqueta ya no cabe en siete bits y ocupa dos bytes.',
      termino: 'tipo-de-cable',
    },
    {
      id: 'edad/primero',
      padre: 'edad',
      nombre: 'Los siete bits de abajo',
      categoria: 'norma',
      queEs: 'ac es 1 0101100. El 1 dice que sigue otro byte, y 0101100 es 44.',
      porQue: 'Van primero los de menos peso, y así quien lee los va poniendo cada vez más arriba.',
      cita: PB('«Base 128 Varints»'),
    },
    {
      id: 'edad/segundo',
      padre: 'edad',
      nombre: 'Los que faltaban',
      categoria: 'norma',
      queEs: '02 es 0 0000010. El 0 dice que se acaba, y 2 por 128 son 256. Con los 44 de antes, 300.',
      porQue: 'Sin el primer bit a 0 el lector seguiría leyendo bytes que son de otro campo.',
      cita: PB('«Base 128 Varints»'),
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'id',
      hacia: 'x',
      explicacion: 'Van por orden de número, y no es obligatorio.',
    },
    { tipo: 'precede', desde: 'x', hacia: 'y', explicacion: 'Acaba uno y empieza la etiqueta del otro.' },
    { tipo: 'precede', desde: 'y', hacia: 'vx', explicacion: 'Van seguidos, sin nada entre ellos.' },
    {
      tipo: 'precede',
      desde: 'vx',
      hacia: 'color',
      explicacion: 'Entre los dos tendría que estar el campo 5.',
    },
    { tipo: 'precede', desde: 'color', hacia: 'edad', explicacion: 'Es el último que hay que saltar.' },
    {
      tipo: 'describe',
      desde: 'id/etiqueta',
      hacia: 'id/valor',
      explicacion: 'Dice que es un varint, y que hay que leer hasta un byte que empiece por 0.',
    },
    {
      tipo: 'describe',
      desde: 'x/etiqueta',
      hacia: 'x/valor',
      explicacion: 'Dice que son cuatro bytes, sin mirarlos.',
    },
    {
      tipo: 'describe',
      desde: 'edad/etiqueta',
      hacia: 'edad/primero',
      explicacion: 'Empieza aquí un varint.',
    },
    {
      tipo: 'controla',
      desde: 'edad/primero',
      hacia: 'edad/segundo',
      explicacion: 'Su primer bit es un 1, así que hay que leer también el siguiente.',
    },
  ],
  recorridos: [
    {
      id: 'leer-la-edad',
      titulo: 'Leer la edad',
      pasos: [
        { pieza: 'id/etiqueta', texto: 'Campo 1, un varint. No es el que buscamos.' },
        { pieza: 'id/valor', texto: 'Empieza por 0, así que acaba aquí.' },
        { pieza: 'x', texto: 'Campo 2, cuatro bytes. Se saltan.' },
        { pieza: 'y', texto: 'Lo mismo.' },
        { pieza: 'vx', texto: 'Y lo mismo.' },
        { pieza: 'color', texto: 'Y otra vez. No hay manera de llegar al 7 sin pasar por todos.' },
        { pieza: 'edad/etiqueta', texto: 'Campo 7. Este es.' },
        { pieza: 'edad/primero', texto: '44, y sigue.' },
        { pieza: 'edad/segundo', texto: '256 más. La edad es 300.' },
      ],
    },
  ],
  fuentes: [PB('«Message Structure»'), PB('«Base 128 Varints»'), PB('«Non-varint Numbers»')],
};

export default diseccion;
