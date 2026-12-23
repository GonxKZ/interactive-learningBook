import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const INTERPRETE = '09-2026-cpython-interpreter';
const BYTECODES = 'cpython-2026-bytecodes-c-3-14-4';
const CODIGO = 'cpython-2026-pycore-code-h-3-14-4';

const texto = `80 00
57 01
2c 05  11 00  00 00 00 00 00 00 00 00
5e 02
2c 0b  11 00  00 00 00 00 00 00 00 00
23 00
`;

const tramo = (linea: number, columna: number, columnaFinal: number) => ({
  linea,
  columna,
  lineaFinal: linea,
  columnaFinal,
});

const diseccion: Diseccion = {
  id: 'dis-bytes-de-una-funcion',
  titulo: 'Los 32 bytes de `area`',
  pregunta: '¿Dónde pone que hay que multiplicar, y para qué son tantos ceros?',
  gramatica: 'txt',
  texto,
  seLee:
    'Empieza. Pon en la pila las variables 0 y 1 y multiplícalas. Pon un 2 encima y divide entre él. Devuelve lo que haya quedado arriba.',
  tramos: {
    empezar: [tramo(1, 1, 6)],
    variables: [tramo(2, 1, 6)],
    'variables/cuales': [tramo(2, 4, 6)],
    multiplicar: [tramo(3, 1, 38)],
    'multiplicar/codigo': [tramo(3, 1, 3)],
    'multiplicar/operador': [tramo(3, 4, 6)],
    'multiplicar/contador': [tramo(3, 8, 13)],
    'multiplicar/sitio': [tramo(3, 15, 38)],
    dos: [tramo(4, 1, 6)],
    dividir: [tramo(5, 1, 38)],
    'dividir/operador': [tramo(5, 4, 6)],
    devolver: [tramo(6, 1, 6)],
  },
  piezas: [
    {
      id: 'empezar',
      padre: null,
      nombre: '`RESUME`',
      categoria: 'implementacion',
      queEs: 'La primera instrucción de una función corriente. No toca la pila.',
      porQue:
        'Es un buen momento para mirar si alguien ha pedido algo, como que se pare el programa o que se le dé el turno a otro hilo.',
      sinElla: 'Una función que se llama a sí misma sin parar no dejaría entrar a nadie.',
      cita: { recurso: BYTECODES, lugar: '`RESUME`' },
    },
    {
      id: 'variables',
      padre: null,
      nombre: '`LOAD_FAST_BORROW_LOAD_FAST_BORROW`',
      categoria: 'implementacion',
      queEs: 'Pone dos variables locales en la pila, una detrás de otra.',
      porQue:
        'Poner dos variables seguidas es muy corriente, y con una sola instrucción el bucle da una vuelta en vez de dos.',
      sinElla: 'La multiplicación no encontraría nada en la pila.',
      cita: { recurso: BYTECODES, lugar: '`LOAD_FAST_BORROW_LOAD_FAST_BORROW`' },
    },
    {
      id: 'variables/cuales',
      padre: 'variables',
      nombre: '`01`, qué variables',
      categoria: 'implementacion',
      queEs: 'La primera cifra es la variable 0, `base`, y la segunda, la 1, `altura`.',
      porQue: 'En un byte caben dos números de cuatro bits, y las variables se conocen por su número.',
      detalle: ['Los nombres están en `co_varnames`, en ese orden, y mientras se ejecuta no se miran.'],
    },
    {
      id: 'multiplicar',
      padre: null,
      nombre: '`BINARY_OP`, con el `*`',
      categoria: 'implementacion',
      queEs: 'Saca dos valores de la pila, los multiplica y deja el resultado.',
      porQue: 'Todas las operaciones de dos valores comparten instrucción, y el dato dice cuál es.',
      sinElla: 'En la pila seguirían la base y la altura.',
      cita: { recurso: INTERPRETE, lugar: '«The evaluation stack»' },
    },
    {
      id: 'multiplicar/codigo',
      padre: 'multiplicar',
      nombre: '`2c`, el código',
      categoria: 'implementacion',
      queEs: 'El número de `BINARY_OP` en la 3.14. Cuando se especialice, este byte será otro.',
      porQue: 'El intérprete elige qué hacer con este número, como con el `case` de un `switch`.',
      termino: 'codigo-de-operacion',
      cita: { recurso: INTERPRETE, lugar: '«Instruction decoding»' },
    },
    {
      id: 'multiplicar/operador',
      padre: 'multiplicar',
      nombre: '`05`, el dato',
      categoria: 'implementacion',
      queEs: 'Qué operación es. El 5 es una multiplicación y el 0, una suma.',
      porQue: 'Cada instrucción lleva un byte de dato, lo use o no.',
      cita: { recurso: INTERPRETE, lugar: '«Instruction decoding»' },
    },
    {
      id: 'multiplicar/contador',
      padre: 'multiplicar',
      nombre: '`11 00`, el contador',
      categoria: 'implementacion',
      queEs: 'Cuánto falta para que esta instrucción intente especializarse. Aquí, una ejecución más.',
      porQue:
        'Con la primera ejecución aún no se sabe si la función se va a usar otra vez, y con dos ya es probable.',
      detalle: [
        'Son dos bytes, con el pequeño delante. 0x0011 lleva un 1 en los doce bits altos, que es la cuenta, y otro 1 en los cuatro bajos, que dice cuánto esperar si el intento sale mal.',
      ],
      cita: { recurso: CODIGO, lugar: '`ADAPTIVE_WARMUP_VALUE`' },
    },
    {
      id: 'multiplicar/sitio',
      padre: 'multiplicar',
      nombre: 'Ocho bytes a cero',
      categoria: 'implementacion',
      queEs: 'Sitio para apuntar lo que se aprenda de los valores que pasan por aquí.',
      porQue:
        'Las instrucciones de una misma familia tienen que medir lo mismo, y así se puede cambiar una por otra sin mover las siguientes.',
      sinElla: 'Habría que guardarlo en otro lado y gastar una lectura más para llegar.',
      termino: 'cache-en-linea',
      cita: { recurso: INTERPRETE, lugar: '«Inline cache entries» y «Families of instructions»' },
    },
    {
      id: 'dos',
      padre: null,
      nombre: '`LOAD_SMALL_INT`',
      categoria: 'implementacion',
      queEs: 'Pone en la pila el entero que lleva en su dato, un 2.',
      porQue: 'Los enteros pequeños ya están hechos, y el dato basta para saber cuál es.',
      sinElla: 'La división no tendría entre qué dividir.',
      cita: { recurso: BYTECODES, lugar: '`LOAD_SMALL_INT`' },
    },
    {
      id: 'dividir',
      padre: null,
      nombre: '`BINARY_OP`, con la `/`',
      categoria: 'implementacion',
      queEs: 'La misma instrucción de antes, con otro dato y con su propio sitio para apuntar.',
      porQue: 'Por aquí pueden pasar otros tipos, así que cada una aprende por su cuenta.',
      sinElla: 'La función devolvería el doble del área.',
      cita: { recurso: INTERPRETE, lugar: '«Inline cache entries»' },
    },
    {
      id: 'dividir/operador',
      padre: 'dividir',
      nombre: '`0b`, el dato',
      categoria: 'implementacion',
      queEs: 'Un 11, que en esta versión es la división con decimales.',
      porQue: 'Es lo único que distingue esta instrucción de la multiplicación.',
    },
    {
      id: 'devolver',
      padre: null,
      nombre: '`RETURN_VALUE`',
      categoria: 'implementacion',
      queEs: 'Saca el valor de arriba y vuelve con él a quien llamó.',
      porQue: 'La cuenta ha terminado y el resultado es lo único que queda en la pila.',
      sinElla: 'El intérprete seguiría leyendo los bytes que haya detrás.',
      cita: { recurso: INTERPRETE, lugar: '«Python-to-Python calls»' },
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'variables',
      hacia: 'multiplicar',
      explicacion: 'Le deja en la pila la base y la altura.',
    },
    {
      tipo: 'alimenta',
      desde: 'multiplicar',
      hacia: 'dividir',
      explicacion: 'Su resultado se queda en la pila mientras se pone el 2 encima.',
    },
    { tipo: 'alimenta', desde: 'dos', hacia: 'dividir', explicacion: 'Le deja el divisor.' },
    { tipo: 'alimenta', desde: 'dividir', hacia: 'devolver', explicacion: 'Le deja el área.' },
    {
      tipo: 'controla',
      desde: 'multiplicar/contador',
      hacia: 'multiplicar/codigo',
      explicacion: 'Cuando llega a cero, la instrucción intenta cambiarse por otra más concreta.',
    },
    {
      tipo: 'controla',
      desde: 'variables/cuales',
      hacia: 'variables',
      explicacion: 'La instrucción es la misma para cualquier pareja. El dato dice de cuál se trata.',
    },
    {
      tipo: 'controla',
      desde: 'multiplicar/operador',
      hacia: 'multiplicar',
      explicacion: 'Con un 0 aquí, `area` sumaría la base y la altura.',
    },
    {
      tipo: 'controla',
      desde: 'dividir/operador',
      hacia: 'dividir',
      explicacion: 'Con un 5 aquí, `area` multiplicaría por 2.',
    },
    {
      tipo: 'describe',
      desde: 'multiplicar/sitio',
      hacia: 'variables',
      explicacion: 'Lo que se escribe aquí depende de qué valores hayan llegado.',
    },
    {
      tipo: 'precede',
      desde: 'empezar',
      hacia: 'variables',
      explicacion: 'Primero se mira si hay algo pendiente.',
    },
  ],
  recorridos: [
    {
      id: 'seis-por-siete',
      titulo: 'Qué hay en la pila con area(6, 7)',
      pasos: [
        { pieza: 'variables', texto: 'Quedan un 6 y encima un 7.' },
        { pieza: 'multiplicar', texto: 'Los saca y deja un 42.' },
        { pieza: 'dos', texto: 'Encima del 42 pone un 2.' },
        { pieza: 'dividir', texto: 'Saca los dos y deja 21.0.' },
        { pieza: 'devolver', texto: 'Se lleva el 21.0, y la pila queda vacía.' },
      ],
    },
    {
      id: 'cuanto-es-sitio',
      titulo: 'Cuántos bytes son instrucciones',
      pasos: [
        { pieza: 'empezar', texto: 'Cada instrucción ocupa dos bytes, y aquí hay seis. Son doce.' },
        { pieza: 'multiplicar/contador', texto: 'La multiplicación lleva detrás diez más.' },
        { pieza: 'dividir', texto: 'Y la división, otros diez. Con esos veinte salen los 32.' },
      ],
    },
  ],
  fuentes: [
    { recurso: INTERPRETE, lugar: '«Instruction decoding» e «Inline cache entries»' },
    { recurso: BYTECODES, lugar: '`BINARY_OP`' },
    { recurso: CODIGO, lugar: '`ADAPTIVE_WARMUP_VALUE`' },
  ],
};

export default diseccion;
