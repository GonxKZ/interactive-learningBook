import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const norma = (lugar: string) => ({ recurso: 'fette-2011-rfc6455-websocket', lugar });

const texto = '81 84 ea 1a b2 6e 82 75 de 0f\n';

/** Un tramo de la única línea, contando columnas desde 1. */
const tramo = (columna: number, columnaFinal: number) =>
  [{ linea: 1, columna, lineaFinal: 1, columnaFinal }] as const;

const diseccion: Diseccion = {
  id: 'dis-una-trama-de-websocket',
  titulo: 'Una trama de WebSocket',
  pregunta: '¿Dónde está el «hola» en estos diez bytes?',
  gramatica: 'txt',
  texto,
  seLee:
    'Soy un mensaje de texto entero, tapado con una máscara y de cuatro bytes. La máscara es ea 1a b2 6e, y debajo de lo que viene después pone «hola».',
  tramos: {
    primero: tramo(1, 3),
    'primero/fin': tramo(1, 2),
    'primero/tipo': tramo(2, 3),
    segundo: tramo(4, 6),
    'segundo/tapado': tramo(4, 5),
    'segundo/longitud': tramo(5, 6),
    mascara: tramo(7, 18),
    datos: tramo(19, 30),
    'datos/primera-letra': tramo(19, 21),
  },
  piezas: [
    {
      id: 'primero',
      padre: null,
      nombre: 'El primer byte',
      categoria: 'norma',
      queEs: 'Dice qué clase de trama es y si acaba aquí el mensaje.',
      porQue: 'Quien recibe tiene que saber qué hacer con los datos antes de leerlos.',
      cita: norma('§5.2'),
    },
    {
      id: 'primero/fin',
      padre: 'primero',
      nombre: 'FIN y tres bits libres',
      ingles: 'FIN, RSV1, RSV2, RSV3',
      categoria: 'norma',
      queEs: 'El `8` es `1000` en binario. El uno es FIN y dice que esta es la última trama del mensaje.',
      porQue: 'Un mensaje puede ir en varias tramas, si se empieza a mandar sin saber lo que va a medir.',
      sinElla: 'No se sabría cuándo entregar el mensaje al programa.',
      detalle: [
        'Los otros tres bits valen cero, salvo que los dos lados hayan acordado una extensión. La de comprimir mensajes usa el primero.',
      ],
    },
    {
      id: 'primero/tipo',
      padre: 'primero',
      nombre: 'El tipo',
      ingles: 'opcode',
      categoria: 'norma',
      queEs: 'Un 1 es texto y un 2, bytes cualesquiera. El 8 es cerrar, el 9 *ping* y el 10 *pong*.',
      porQue: 'La página recibe los textos y los bytes de manera distinta, y los otros tres ni los ve.',
      sinElla: 'Un *ping* llegaría al programa como si fuera un mensaje.',
      detalle: ['El 0 quiere decir que sigue el mensaje anterior, que venía partido.'],
      cita: norma('§5.2 y §11.8'),
    },
    {
      id: 'segundo',
      padre: null,
      nombre: 'El segundo byte',
      categoria: 'norma',
      queEs: 'Dice si los datos van tapados y cuánto miden.',
      porQue: 'Por TCP llegan bytes seguidos. Sin una longitud no se sabe dónde acaba la trama.',
      cita: norma('§5.2'),
    },
    {
      id: 'segundo/tapado',
      padre: 'segundo',
      nombre: 'Hay máscara',
      ingles: 'MASK',
      categoria: 'norma',
      queEs: 'El `8` es un 1 y tres ceros. El uno dice que vienen cuatro bytes de máscara.',
      porQue: 'Las tramas del servidor no la llevan, y así no gastan esos cuatro bytes.',
      sinElla: 'Quien recibe no sabría si los datos empiezan ya o cuatro bytes más allá.',
      detalle: ['Un servidor que recibe una trama con este bit a cero tiene que cerrar la conexión.'],
      cita: norma('§5.1'),
    },
    {
      id: 'segundo/longitud',
      padre: 'segundo',
      nombre: 'La longitud',
      ingles: 'payload length',
      categoria: 'norma',
      queEs: 'Cuatro bytes de datos. Son siete bits, los tres de abajo del `8` y los cuatro del `4`.',
      porQue: 'Casi todos los mensajes son cortos. Con un byte sobra para los de hasta 125.',
      sinElla: 'No se sabría dónde empieza la trama siguiente.',
      detalle: [
        'El 126 dice que la longitud está en los dos bytes siguientes, y el 127, en los ocho siguientes.',
      ],
    },
    {
      id: 'mascara',
      padre: null,
      nombre: 'La máscara',
      ingles: 'masking key',
      categoria: 'norma',
      queEs: 'Cuatro bytes al azar, distintos en cada trama. El navegador los elige y la página no los ve.',
      porQue:
        'Una página podría mandar algo con la forma de una petición de HTTP y engañar a un servidor intermedio. Así no sabe qué bytes saldrán.',
      sinElla: 'La página decidiría exactamente lo que va por el cable.',
      detalle: ['No es un cifrado. Quien vea la trama ve también la máscara.'],
      cita: norma('§5.3 y §10.3'),
    },
    {
      id: 'datos',
      padre: null,
      nombre: 'Los datos, tapados',
      ingles: 'payload data',
      categoria: 'norma',
      queEs: '«hola» en UTF-8 son `68 6f 6c 61`. Aquí van con un XOR por encima.',
      porQue: 'Es lo que se quería mandar.',
      detalle: ['Si los datos son más largos que la máscara, se vuelve a empezar por su primer byte.'],
      cita: norma('§5.3'),
    },
    {
      id: 'datos/primera-letra',
      padre: 'datos',
      nombre: 'La hache',
      categoria: 'observacion',
      queEs: '`82` con un XOR de `ea` da `68`, que es la «h» en UTF-8.',
      porQue:
        'Hacer dos veces el mismo XOR deja las cosas como estaban, así que tapar y destapar es lo mismo.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'primero/tipo',
      hacia: 'datos',
      explicacion: 'Con un 1 los datos tienen que ser UTF-8 correcto. Si no, se cierra la conexión.',
    },
    {
      tipo: 'describe',
      desde: 'primero/fin',
      hacia: 'datos',
      explicacion: 'Después de estos cuatro bytes no hay más mensaje.',
    },
    {
      tipo: 'describe',
      desde: 'segundo/tapado',
      hacia: 'mascara',
      explicacion: 'Con ese bit a cero, los cuatro bytes de la máscara no estarían.',
    },
    {
      tipo: 'describe',
      desde: 'segundo/longitud',
      hacia: 'datos',
      explicacion: 'Cuenta los datos y no la máscara.',
    },
    {
      tipo: 'transforma',
      desde: 'mascara',
      hacia: 'datos',
      explicacion: 'El byte número n de los datos lleva un XOR con el byte n mod 4 de la máscara.',
    },
    {
      tipo: 'necesita',
      desde: 'datos/primera-letra',
      hacia: 'mascara',
      explicacion: 'Le toca el primer byte, `ea`.',
    },
  ],
  recorridos: [
    {
      id: 'leerla',
      titulo: 'Leerla como lo hace el servidor',
      pasos: [
        { pieza: 'primero/fin', texto: 'El mensaje acaba en esta trama.' },
        { pieza: 'primero/tipo', texto: 'Es texto.' },
        { pieza: 'segundo/tapado', texto: 'Hay máscara. Si no la hubiera, cerraría.' },
        {
          pieza: 'segundo/longitud',
          texto: 'Son 4 bytes. Como es menos de 126, no hay más longitud que leer.',
        },
        { pieza: 'mascara', texto: 'Lee los cuatro bytes siguientes y los guarda.' },
        { pieza: 'datos', texto: 'Lee otros cuatro, les hace el XOR y entrega «hola».' },
      ],
    },
  ],
  fuentes: [
    norma('§5'),
    { recurso: '16_lib_2013_grigorik_hpbn_17_websocket', lugar: '«Binary Framing Layer»' },
  ],
};

export default diseccion;
