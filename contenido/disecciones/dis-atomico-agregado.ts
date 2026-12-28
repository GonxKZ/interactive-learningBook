import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const tabla = { recurso: '17-2026-nvidia-cuda-binary-utilities-13-5', lugar: '§4.2, tabla 7' };

const texto = `0010  S2R R0, SR_LANEID ;
0020  VOTEU.ANY UR4, UPT, PT ;
0030  MOV R2, c[0x0][0x160] ;
0040  UFLO.U32 UR5, UR4 ;
0050  POPC R5, UR4 ;
0060  IMAD.MOV.U32 R3, RZ, RZ, c[0x0][0x164] ;
0070  ISETP.EQ.U32.AND P0, PT, R0, UR5, PT ;
0080  ULDC.64 UR4, c[0x0][0x118] ;
0090  @P0 RED.E.ADD.STRONG.GPU [R2.64], R5 ;
`;

const lineas = texto.split('\n');

const linea = (n: number) => ({
  linea: n,
  columna: 1,
  lineaFinal: n,
  columnaFinal: (lineas[n - 1] ?? '').length + 1,
});

/** El trozo de una línea que dice exactamente eso. */
const trozo = (n: number, que: string) => {
  const columna = (lineas[n - 1] ?? '').indexOf(que) + 1;
  return { linea: n, columna, lineaFinal: n, columnaFinal: columna + que.length };
};

const diseccion: Diseccion = {
  id: 'dis-atomico-agregado',
  titulo: '`atomicAdd(contador, 1)`, en SASS',
  pregunta: '¿Cómo suman uno los 32 carriles con un solo atómico?',
  gramatica: 'asm',
  texto,
  seLee:
    'Mira qué carriles están activos. Elige uno y cuenta cuántos hay. El elegido suma esa cantidad en el contador, y los demás no hacen nada.',
  tramos: {
    carril: [linea(1)],
    votar: [linea(2)],
    direccion: [linea(3), linea(6)],
    elegir: [linea(4)],
    contar: [linea(5)],
    comparar: [linea(7)],
    constante: [linea(8)],
    sumar: [linea(9)],
    'sumar/guarda': [trozo(9, '@P0')],
    'sumar/red': [trozo(9, 'RED.E.ADD')],
    'sumar/alcance': [trozo(9, 'STRONG.GPU')],
    'sumar/cuanto': [trozo(9, 'R5')],
  },
  piezas: [
    {
      id: 'carril',
      padre: null,
      nombre: 'Qué carril soy',
      categoria: 'observacion',
      queEs: 'Deja en `R0` el número del carril, de 0 a 31.',
      porQue: 'Hará falta para saber si a este hilo le toca hacer el atómico.',
      sinElla: 'Ninguno sabría si es el elegido.',
      cita: tabla,
    },
    {
      id: 'votar',
      padre: null,
      nombre: '`VOTEU.ANY`',
      categoria: 'observacion',
      queEs:
        'Todos los que ejecutan esta línea votan que sí. En `UR4` queda un bit por carril, encendido en los que estaban.',
      porQue: 'Dentro de un `if` podría haber solo unos cuantos, y hay que saber cuáles.',
      sinElla: 'Habría que dar por hecho que están los 32.',
      detalle: ['`UR4` es un registro uniforme. Hay uno para todo el warp, y no uno por carril.'],
      termino: 'votacion-de-warp',
      cita: tabla,
    },
    {
      id: 'direccion',
      padre: null,
      nombre: 'La dirección del contador',
      categoria: 'observacion',
      queEs: 'Las dos mitades del puntero, que van a `R2` y a `R3`.',
      porQue:
        'Sale de los parámetros del kernel, y por eso es la misma en todos los hilos. El compilador lo sabe, y de ahí viene lo demás.',
    },
    {
      id: 'elegir',
      padre: null,
      nombre: '`UFLO`',
      ingles: 'uniform find leading one',
      categoria: 'observacion',
      queEs: 'Busca el bit encendido más alto de `UR4`. Es el último carril activo.',
      porQue: 'Tiene que ser uno de los que están. El 0 podría haberse ido por otra rama.',
      sinElla: 'No habría a quién encargarle el atómico.',
      cita: tabla,
    },
    {
      id: 'contar',
      padre: null,
      nombre: '`POPC`',
      ingles: 'population count',
      categoria: 'observacion',
      queEs: 'Cuenta los bits encendidos de `UR4`.',
      porQue: 'Cada carril quería sumar 1, así que entre todos suman tantos como haya.',
      sinElla: 'El elegido sumaría solo su 1.',
      cita: tabla,
    },
    {
      id: 'comparar',
      padre: null,
      nombre: '¿Soy yo?',
      categoria: 'observacion',
      queEs: 'Compara el número del carril con el del elegido y pone la respuesta en `P0`.',
      porQue: 'Sale verdadero en un carril y falso en los otros 31.',
      cita: tabla,
    },
    {
      id: 'constante',
      padre: null,
      nombre: '`ULDC`',
      categoria: 'observacion',
      queEs: 'Trae un valor de la zona de constantes a dos registros uniformes.',
      porQue:
        'Sale en todos los kernels de este capítulo que tocan la memoria global. No hemos encontrado dónde explica NVIDIA qué hay ahí.',
      cita: tabla,
    },
    {
      id: 'sumar',
      padre: null,
      nombre: 'El atómico',
      categoria: 'observacion',
      queEs: 'Lo único que llega a la memoria. Uno por warp.',
      porQue: 'Con él quedan hechas las 32 sumas, y el contador solo ha tenido que atender una vez.',
      termino: 'atomico-agregado-por-warp',
      cita: tabla,
    },
    {
      id: 'sumar/guarda',
      padre: 'sumar',
      nombre: '`@P0`',
      categoria: 'observacion',
      queEs: 'Solo cuenta para el carril que tiene verdadero en `P0`.',
      porQue: 'Así no hace falta ningún salto.',
    },
    {
      id: 'sumar/red',
      padre: 'sumar',
      nombre: '`RED`',
      ingles: 'reduction operation',
      categoria: 'observacion',
      queEs: 'El atómico que no devuelve nada.',
      porQue: 'Nuestro programa no usa el valor que había, así que no hay por qué traerlo.',
      cita: tabla,
    },
    {
      id: 'sumar/alcance',
      padre: 'sumar',
      nombre: '`STRONG.GPU`',
      categoria: 'observacion',
      queEs: 'Dice que la suma vale entre todos los hilos de la tarjeta.',
      porQue: 'Es el alcance de `atomicAdd` cuando se escribe sin sufijo.',
      cita: { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§5.4.5.1' },
    },
    {
      id: 'sumar/cuanto',
      padre: 'sumar',
      nombre: '`R5`',
      categoria: 'observacion',
      queEs: 'Lo que se suma. Es la cuenta de carriles, y no el 1 que habíamos escrito.',
      porQue: 'Con el warp entero vale 32.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'votar',
      hacia: 'elegir',
      explicacion: 'El elegido sale de los que han votado.',
    },
    {
      tipo: 'alimenta',
      desde: 'votar',
      hacia: 'contar',
      explicacion: 'Se cuentan los mismos bits.',
    },
    {
      tipo: 'necesita',
      desde: 'comparar',
      hacia: 'elegir',
      explicacion: 'Cada carril se compara con el elegido.',
    },
    {
      tipo: 'necesita',
      desde: 'comparar',
      hacia: 'carril',
      explicacion: 'Y para eso tiene que saber quién es.',
    },
    {
      tipo: 'controla',
      desde: 'comparar',
      hacia: 'sumar/guarda',
      explicacion: '`P0` decide quién hace el atómico.',
    },
    {
      tipo: 'alimenta',
      desde: 'contar',
      hacia: 'sumar/cuanto',
      explicacion: '`POPC` deja en `R5` la cantidad que se va a sumar.',
    },
    {
      tipo: 'apunta',
      desde: 'direccion',
      hacia: 'sumar',
      explicacion: '`R2` y `R3` juntos dicen dónde está el contador.',
    },
    {
      tipo: 'precede',
      desde: 'constante',
      hacia: 'sumar',
      explicacion: 'Se ejecuta justo antes. Reutiliza `UR4`, que ya no hacía falta.',
    },
    {
      tipo: 'describe',
      desde: 'sumar/alcance',
      hacia: 'sumar/red',
      explicacion: 'Con quién tiene que ser indivisible la suma.',
    },
  ],
  recorridos: [
    {
      id: 'warp-entero',
      titulo: 'Con los 32 carriles',
      pasos: [
        { pieza: 'votar', texto: 'Están todos. En `UR4` hay 32 bits encendidos.' },
        { pieza: 'elegir', texto: 'El más alto es el del carril 31.' },
        { pieza: 'contar', texto: 'Son 32.' },
        { pieza: 'comparar', texto: 'Solo el carril 31 saca verdadero.' },
        { pieza: 'sumar', texto: 'El 31 suma 32 en el contador, y el warp ha terminado.' },
      ],
    },
    {
      id: 'medio-warp',
      titulo: 'Si solo han entrado los pares',
      pasos: [
        { pieza: 'votar', texto: 'Los impares no ejecutan esta línea y sus bits quedan apagados.' },
        { pieza: 'elegir', texto: 'El más alto de los encendidos es el del carril 30.' },
        { pieza: 'contar', texto: 'Son 16.' },
        { pieza: 'sumar', texto: 'El 30 suma 16.' },
      ],
    },
  ],
  fuentes: [tabla],
};

export default diseccion;
