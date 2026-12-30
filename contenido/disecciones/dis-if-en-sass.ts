import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const UTILES = '17-2026-nvidia-cuda-binary-utilities-13-5';
const tabla = { recurso: UTILES, lugar: '§4.2, tabla 7' };

const texto = `0060  LOP3.LUT R0, R0, 0x1, RZ, 0xc0, !PT ;
0070  BSSY B0, 0x190 ;
0080  ISETP.NE.U32.AND P0, PT, R0, 0x1, PT ;
0090  @P0 BRA 0x120 ;
00a0  MOV R0, 0x3f7ff972 ;
00b0  IMAD.MOV.U32 R4, RZ, RZ, 0x1 ;
00c0  FFMA R5, R5, R0, -0.5 ;
00d0  IADD3 R4, R4, 0x1, RZ ;
00e0  FFMA R5, R5, R0, -0.5 ;
00f0  ISETP.NE.AND P0, PT, R4, 0x186a0, PT ;
0100  @P0 BRA 0xd0 ;
0110  BRA 0x180 ;
0120  MOV R4, RZ ;
0130  IMAD.MOV.U32 R0, RZ, RZ, 0x3f800347 ;
0140  IADD3 R4, R4, 0x1, RZ ;
0150  FFMA R5, R5, R0, 0.5 ;
0160  ISETP.NE.AND P0, PT, R4, 0x186a0, PT ;
0170  @P0 BRA 0x140 ;
0180  BSYNC B0 ;
`;

const lineas = texto.split('\n');

/** Líneas enteras, desde la primera hasta la última, las dos incluidas. */
const desde = (linea: number, lineaFinal = linea) => ({
  linea,
  columna: 1,
  lineaFinal,
  columnaFinal: (lineas[lineaFinal - 1] ?? '').length + 1,
});

/** El trozo de una línea que dice exactamente eso. */
const trozo = (linea: number, que: string) => {
  const columna = (lineas[linea - 1] ?? '').indexOf(que) + 1;
  return { linea, columna, lineaFinal: linea, columnaFinal: columna + que.length };
};

const diseccion: Diseccion = {
  id: 'dis-if-en-sass',
  titulo: 'Un `if` con `else`, en SASS',
  pregunta: '¿Dónde se separan los hilos y dónde se vuelven a juntar?',
  gramatica: 'asm',
  texto,
  seLee:
    'Mira si tu número es par. Apunta que todos se tienen que juntar al final. Los pares saltan a su bucle; los impares siguen por el suyo y, cuando acaban, saltan a la cita. En la cita se espera a los demás.',
  tramos: {
    pregunta: [desde(1), desde(3)],
    'pregunta/paridad': [trozo(1, 'LOP3.LUT R0, R0, 0x1, RZ, 0xc0, !PT')],
    'pregunta/predicado': [trozo(3, 'ISETP.NE.U32.AND P0, PT, R0, 0x1, PT')],
    apuntar: [desde(2)],
    'apuntar/barrera': [trozo(2, 'B0')],
    'apuntar/destino': [trozo(2, '0x190')],
    salto: [desde(4)],
    'salto/guarda': [trozo(4, '@P0')],
    'salto/destino': [trozo(4, '0x120')],
    impares: [desde(5, 12)],
    'impares/bucle': [desde(8, 11)],
    'impares/salida': [desde(12)],
    pares: [desde(13, 18)],
    'pares/cuenta': [trozo(16, 'FFMA R5, R5, R0, 0.5')],
    'pares/vueltas': [trozo(17, '0x186a0')],
    cita: [desde(19)],
  },
  piezas: [
    {
      id: 'pregunta',
      padre: null,
      nombre: 'La condición',
      categoria: 'observacion',
      queEs: 'Las dos instrucciones que calculan `i % 2 == 0`. Las ejecuta el warp entero.',
      porQue: 'Antes de separar a nadie, cada hilo tiene que saber por qué rama va.',
      sinElla: 'El salto no tendría con qué decidir.',
      detalle: [
        'Entre las dos se ha colado `BSSY`. El compilador ordena las instrucciones como le conviene.',
      ],
    },
    {
      id: 'pregunta/paridad',
      padre: 'pregunta',
      nombre: 'El último bit',
      categoria: 'observacion',
      queEs:
        'Se queda con el último bit de `R0`, que traía el número del hilo. Después, `R0` vale 0 en los pares y 1 en los impares.',
      porQue: 'El resto de dividir entre dos es el último bit, y sacarlo no necesita ninguna división.',
      detalle: [
        '`LOP3` hace cualquier operación lógica con tres operandos. El `0xc0` es la tabla de la que toca aquí, que es un AND de los dos primeros.',
      ],
      cita: tabla,
    },
    {
      id: 'pregunta/predicado',
      padre: 'pregunta',
      nombre: '`P0`',
      ingles: 'predicate register',
      categoria: 'observacion',
      queEs:
        'Compara `R0` con 1 y pone verdadero en `P0` si son distintos. `P0` es un registro de un bit, y cada hilo tiene el suyo.',
      porQue: 'La respuesta es un sí o un no por carril. Los 32 juntos dicen quién va por cada rama.',
      cita: tabla,
    },
    {
      id: 'apuntar',
      padre: null,
      nombre: '`BSSY`',
      categoria: 'observacion',
      queEs: 'Apunta en `B0` qué hilos entran en el `if`, para saber después a quién hay que esperar.',
      porQue:
        'Tiene que ir antes del salto. Después, los hilos ya están separados y nadie sabría cuántos eran.',
      sinElla: '`BSYNC` no sabría a quién espera.',
      detalle: [
        'NVIDIA la describe en media línea: «Barrier Set Convergence Synchronization Point». No publica nada más de ella.',
      ],
      cita: tabla,
    },
    {
      id: 'apuntar/barrera',
      padre: 'apuntar',
      nombre: '`B0`',
      categoria: 'observacion',
      queEs: 'El sitio donde se apunta. Si dentro de una parte separada hay otra, la segunda usa `B1`.',
      porQue: 'Cada punto de reunión tiene su propia lista de hilos.',
    },
    {
      id: 'apuntar/destino',
      padre: 'apuntar',
      nombre: '`0x190`',
      categoria: 'observacion',
      queEs: 'La dirección donde seguirán todos juntos. Es la instrucción que va detrás de `BSYNC`.',
      porQue: 'Así queda dicho desde el principio dónde acaba la parte en la que van separados.',
    },
    {
      id: 'salto',
      padre: null,
      nombre: 'El salto',
      categoria: 'observacion',
      queEs: 'Aquí se separan. Los hilos pares se van a `0120` y los impares siguen en la línea de abajo.',
      porQue:
        'Las dos ramas son bucles de cien mil vueltas. Merece la pena saltar para que un warp que vaya entero por una no pase por la otra.',
      cita: tabla,
    },
    {
      id: 'salto/guarda',
      padre: 'salto',
      nombre: '`@P0`',
      categoria: 'observacion',
      queEs: 'La instrucción solo cuenta para los hilos que tienen verdadero en `P0`.',
      porQue:
        'Casi todas las instrucciones pueden llevar una guarda como esta. Con ramas cortas, el compilador las usa y no pone ningún salto.',
    },
    {
      id: 'salto/destino',
      padre: 'salto',
      nombre: '`0x120`',
      categoria: 'observacion',
      queEs: 'Donde empieza la rama de los pares.',
      porQue: 'La del `else` se ha quedado delante, así que hay que saltarla.',
    },
    {
      id: 'impares',
      padre: null,
      nombre: 'Rama de los impares',
      categoria: 'observacion',
      queEs: 'El cuerpo del `else`. Mientras se ejecuta, los carriles pares están apagados.',
      porQue: 'Multiplica por 0,9999, que en hexadecimal es `0x3f7ff972`, y resta 0,5.',
      detalle: [
        'La primera cuenta está fuera del bucle, en `00c0`, y el contador empieza en 1. Son las mismas cien mil.',
      ],
    },
    {
      id: 'impares/bucle',
      padre: 'impares',
      nombre: 'Su bucle',
      categoria: 'observacion',
      queEs: 'Suma uno al contador, hace la cuenta, compara y vuelve a `00d0` si faltan vueltas.',
      porQue: 'Aquí se va la mitad del tiempo de un warp dividido.',
    },
    {
      id: 'impares/salida',
      padre: 'impares',
      nombre: 'Ir a la cita',
      categoria: 'observacion',
      queEs: 'Salta por encima de la rama de los pares, hasta `BSYNC`.',
      porQue: 'La otra rama está justo debajo. Sin este salto, los impares la harían también.',
    },
    {
      id: 'pares',
      padre: null,
      nombre: 'Rama de los pares',
      categoria: 'observacion',
      queEs: 'El cuerpo del `if`. Mientras se ejecuta, los apagados son los impares.',
      porQue: 'Multiplica por 1,0001, que en hexadecimal es `0x3f800347`, y suma 0,5.',
      detalle: ['No necesita saltar para llegar a la cita, porque es la línea siguiente.'],
    },
    {
      id: 'pares/cuenta',
      padre: 'pares',
      nombre: 'La cuenta',
      categoria: 'observacion',
      queEs: '`x * 1.0001f + 0.5f` en una sola instrucción. `FFMA` multiplica y suma de una vez.',
      porQue:
        'Es la única línea del bucle que hace el trabajo que pedía el programa. Las otras tres llevan el bucle.',
      cita: tabla,
    },
    {
      id: 'pares/vueltas',
      padre: 'pares',
      nombre: '`0x186a0`',
      categoria: 'observacion',
      queEs: 'Cien mil en hexadecimal, las vueltas del bucle.',
      porQue: 'El compilador sabe cuántas son y las ha escrito dentro de la instrucción.',
    },
    {
      id: 'cita',
      padre: null,
      nombre: '`BSYNC`',
      categoria: 'observacion',
      queEs: 'El punto de reunión. El que llega espera a los que están apuntados en `B0`.',
      porQue: 'Desde la línea siguiente, el warp vuelve a ir entero y cada instrucción sirve a los 32.',
      detalle: [
        'Está para no perder tiempo. Si algún hilo ha cedido el paso dentro de la rama con `YIELD`, los demás pueden seguir sin él.',
      ],
      sinElla: 'Lo que queda del kernel se haría dos veces, una por cada grupo.',
      termino: 'reconvergencia',
      cita: tabla,
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'pregunta/predicado',
      hacia: 'salto/guarda',
      explicacion: 'El bit de cada hilo decide si ese hilo salta.',
    },
    {
      tipo: 'necesita',
      desde: 'salto',
      hacia: 'pregunta',
      explicacion: 'Hasta que `P0` no tiene su valor no se puede saltar.',
    },
    {
      tipo: 'necesita',
      desde: 'cita',
      hacia: 'apuntar',
      explicacion: 'La lista de hilos que hay que esperar se hizo al principio, en `B0`.',
    },
    {
      tipo: 'apunta',
      desde: 'salto/destino',
      hacia: 'pares',
      explicacion: '`0120` es la primera línea de la rama de los pares.',
    },
    {
      tipo: 'precede',
      desde: 'apuntar',
      hacia: 'salto',
      explicacion: 'Primero se apuntan todos y después se separan.',
    },
    {
      tipo: 'apunta',
      desde: 'impares/salida',
      hacia: 'cita',
      explicacion: 'Lleva a `0180`, donde se juntan las dos ramas.',
    },
    {
      tipo: 'espera',
      desde: 'impares',
      hacia: 'pares',
      explicacion: 'Las dos ramas no van a la vez. Los hilos de una esperan a que se haga la otra.',
    },
    {
      tipo: 'alimenta',
      desde: 'pregunta/paridad',
      hacia: 'pregunta/predicado',
      explicacion: 'El último bit del número del hilo, en `R0`, es lo que se compara con 1.',
    },
    {
      tipo: 'alimenta',
      desde: 'apuntar/barrera',
      hacia: 'cita',
      explicacion: 'Las dos nombran `B0`. Así se sabe qué lista de hilos corresponde a qué cita.',
    },
    {
      tipo: 'apunta',
      desde: 'apuntar/destino',
      hacia: 'cita',
      explicacion: '`0190` es lo que viene justo después de `BSYNC`, donde acaba la parte separada.',
    },
    {
      tipo: 'espera',
      desde: 'impares/salida',
      hacia: 'impares/bucle',
      explicacion: 'Solo se sale hacia la cita cuando el contador ha llegado a cien mil.',
    },
    {
      tipo: 'controla',
      desde: 'pares/vueltas',
      hacia: 'pares/cuenta',
      explicacion: 'El contador se compara con este número para saber si la cuenta se repite.',
    },
  ],
  recorridos: [
    {
      id: 'un-warp-dividido',
      titulo: 'Un warp con pares e impares',
      pasos: [
        {
          pieza: 'pregunta',
          texto: 'Los 32 hilos calculan si su número es par. La mitad queda con verdadero en `P0`.',
        },
        { pieza: 'apuntar', texto: 'Los 32 quedan apuntados en `B0`.' },
        {
          pieza: 'salto',
          texto: 'Dieciséis saltan y dieciséis no. El warp tiene que elegir por dónde sigue.',
        },
        { pieza: 'impares', texto: 'En una de las ramas da cien mil vueltas con medio warp apagado.' },
        { pieza: 'pares', texto: 'En la otra da otras cien mil, con los carriles cambiados.' },
        {
          pieza: 'cita',
          texto: 'Cuando han llegado los 32, siguen juntos y guardan su resultado con una sola instrucción.',
        },
      ],
    },
    {
      id: 'un-warp-entero',
      titulo: 'Un warp en el que todos son del mismo grupo',
      pasos: [
        {
          pieza: 'pregunta',
          texto: 'Con otra condición, como `i / 32 % 2 == 0`, los 32 hilos sacan la misma respuesta.',
        },
        { pieza: 'salto', texto: 'Saltan todos o no salta ninguno. No hay nada que separar.' },
        { pieza: 'pares', texto: 'El warp da sus cien mil vueltas entero, y la otra rama ni la ve.' },
        { pieza: 'cita', texto: 'En `BSYNC` ya están todos, así que no hay espera.' },
      ],
    },
  ],
  fuentes: [tabla],
};

export default diseccion;
