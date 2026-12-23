import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const tabla = { recurso: '17-2026-nvidia-cuda-binary-utilities-13-5', lugar: '§4.2, tabla 7' };
const sincroniza = { recurso: '17-2026-nvidia-ptx-isa-9-5', lugar: '§8.8' };
const causalidad = { recurso: '17-2026-nvidia-ptx-isa-9-5', lugar: '§8.10.6' };

const texto = `0020  MOV R2, c[0x0][0x160] ;
0030  IMAD.MOV.U32 R3, RZ, RZ, c[0x0][0x164] ;
0040  MOV R5, 0x1 ;
0060  IMAD.MOV.U32 R4, RZ, RZ, RZ ;
0070  YIELD ;
0080  ATOM.E.CAS.STRONG.GPU PT, R0, [R2], R4, R5 ;
0090  ISETP.NE.AND P0, PT, R0, RZ, PT ;
00a0  CCTL.IVALL ;
00b0  @P0 BRA 0x60 ;
00f0  LDG.E R0, [R4.64] ;
0100  IADD3 R7, R0, 0x1, RZ ;
0110  STG.E [R4.64], R7 ;
0120  MEMBAR.ALL.GPU ;
0130  ERRBAR;
0140  ST.E.STRONG.GPU [R2.64], RZ ;
0150  EXIT ;
`;

const lineas = texto.split('\n');

const linea = (n: number) => ({
  linea: n,
  columna: 1,
  lineaFinal: n,
  columnaFinal: (lineas[n - 1] ?? '').length + 1,
});

const diseccion: Diseccion = {
  id: 'dis-cerrojo-en-sass',
  titulo: 'Coger el cerrojo, sumar y soltarlo, en SASS',
  pregunta: '¿Qué pone el compilador por haber escrito `acquire` y `release`?',
  gramatica: 'asm',
  texto,
  seLee:
    'Intenta cambiar el 0 del cerrojo por un 1 y tira la L1. Si no ha podido, vuelve a empezar. Si ha podido, lee el total, suma uno y lo escribe. Espera a que esa escritura se vea en toda la GPU y pone el cerrojo a 0.',
  tramos: {
    preparar: [linea(1), linea(2), linea(3)],
    coger: [linea(4), linea(5), linea(6), linea(7), linea(9)],
    'coger/cas': [linea(6)],
    'coger/otra-vez': [linea(7), linea(9)],
    'coger/yield': [linea(5)],
    vaciar: [linea(8)],
    sumar: [linea(10), linea(11), linea(12)],
    'sumar/leer': [linea(10)],
    'sumar/escribir': [linea(12)],
    soltar: [linea(13), linea(14), linea(15)],
    'soltar/barrera': [linea(13)],
    'soltar/errores': [linea(14)],
    'soltar/escribir': [linea(15)],
    fin: [linea(16)],
  },
  piezas: [
    {
      id: 'preparar',
      padre: null,
      nombre: 'La dirección del cerrojo y un 1',
      categoria: 'observacion',
      queEs: 'El puntero va a `R2` y `R3`, y el 1 que se quiere poner, a `R5`.',
      porQue:
        'Faltan aquí las líneas que preparan el puntero del total y las que vuelven a juntar los carriles después del bucle.',
    },
    {
      id: 'coger',
      padre: null,
      nombre: 'Coger el cerrojo',
      categoria: 'observacion',
      queEs: 'El bucle de `compare_exchange_weak`.',
      porQue: 'Da vueltas mientras lo tenga otro.',
      termino: 'cerrojo-giratorio',
    },
    {
      id: 'coger/yield',
      padre: 'coger',
      nombre: '`YIELD`',
      categoria: 'observacion',
      queEs: 'Deja que sigan otros carriles del warp.',
      porQue:
        'Si el que tiene el cerrojo fuera de este mismo warp, los que giran tienen que dejarle un hueco.',
      cita: tabla,
    },
    {
      id: 'coger/cas',
      padre: 'coger',
      nombre: '`ATOM.E.CAS`',
      ingles: 'compare and swap',
      categoria: 'observacion',
      queEs: 'Si en el cerrojo hay un 0, pone un 1. En `R0` deja lo que había.',
      porQue: 'Mirar y cambiar es una sola operación, así que no pueden entrar dos.',
      sinElla: 'Dos hilos podrían ver el 0 a la vez y entrar los dos.',
      cita: tabla,
    },
    {
      id: 'coger/otra-vez',
      padre: 'coger',
      nombre: '¿Estaba libre?',
      categoria: 'observacion',
      queEs: 'Si `R0` no es 0, el cerrojo era de otro y se salta al principio del bucle.',
      porQue:
        'El salto está detrás de `CCTL.IVALL`, así que la L1 se tira en cada intento, también en los que fallan.',
    },
    {
      id: 'vaciar',
      padre: null,
      nombre: '`CCTL.IVALL`',
      ingles: 'cache control',
      categoria: 'observacion',
      queEs: 'Da por malo todo lo que hay en la L1 del SM.',
      porQue: 'Es lo que añade `acquire`. Después de coger el cerrojo hay que leer lo que dejó el anterior.',
      sinElla:
        'La lectura del total podría encontrar en la L1 un valor de hace varias sumas, como al principio.',
      cita: tabla,
    },
    {
      id: 'sumar',
      padre: null,
      nombre: 'La suma',
      categoria: 'observacion',
      queEs: 'Leer, sumar uno y escribir, con instrucciones corrientes.',
      porQue: 'Aquí dentro no hace falta nada especial, porque solo puede haber un hilo.',
    },
    {
      id: 'sumar/leer',
      padre: 'sumar',
      nombre: '`LDG.E`',
      categoria: 'observacion',
      queEs: 'Una lectura débil, que se queda con la copia de la L1 si la encuentra.',
      porQue: 'Con la L1 recién vaciada tiene que ir a la L2.',
      cita: tabla,
    },
    {
      id: 'sumar/escribir',
      padre: 'sumar',
      nombre: '`STG.E`',
      categoria: 'observacion',
      queEs: 'Manda el total nuevo.',
      porQue: 'El hilo sigue sin esperar a que llegue, y por eso hace falta lo que viene después.',
      cita: tabla,
    },
    {
      id: 'soltar',
      padre: null,
      nombre: 'Soltar el cerrojo',
      categoria: 'observacion',
      queEs: 'Lo que sale de `store(0, memory_order_release)`.',
      porQue: 'Nadie debe ver el cerrojo libre antes que el total nuevo.',
      termino: 'release-y-acquire',
      cita: sincroniza,
    },
    {
      id: 'soltar/barrera',
      padre: 'soltar',
      nombre: '`MEMBAR.ALL.GPU`',
      ingles: 'memory barrier',
      categoria: 'observacion',
      queEs: 'Las escrituras de antes tienen que verse en toda la GPU antes que las de después.',
      porQue: 'Es lo que añade `release`.',
      sinElla: 'El 0 del cerrojo podría adelantar al total por el camino.',
      cita: tabla,
    },
    {
      id: 'soltar/errores',
      padre: 'soltar',
      nombre: '`ERRBAR`',
      ingles: 'error barrier',
      categoria: 'observacion',
      queEs: 'La tabla de instrucciones solo dice su nombre, «Error Barrier».',
      porQue:
        'En los kernels de este capítulo sale siempre detrás de `MEMBAR` si el ámbito es la GPU o el sistema. No hemos encontrado dónde lo explica NVIDIA.',
      cita: tabla,
    },
    {
      id: 'soltar/escribir',
      padre: 'soltar',
      nombre: '`ST.E.STRONG.GPU`',
      categoria: 'observacion',
      queEs: 'Pone el cerrojo a 0.',
      porQue: 'El siguiente que lo mire puede entrar, y va a encontrar el total ya escrito.',
      cita: tabla,
    },
    {
      id: 'fin',
      padre: null,
      nombre: 'Fin',
      categoria: 'observacion',
      queEs: 'El kernel de esta disección hace una sola suma y acaba.',
      porQue: 'El de las cien mil vuelve al principio.',
    },
  ],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'preparar',
      hacia: 'coger/cas',
      explicacion: '`R2` y `R3` dicen dónde está el cerrojo.',
    },
    {
      tipo: 'controla',
      desde: 'coger/cas',
      hacia: 'coger/otra-vez',
      explicacion: 'Lo que había en el cerrojo decide si se entra.',
    },
    {
      tipo: 'precede',
      desde: 'coger/yield',
      hacia: 'coger/cas',
      explicacion: 'Se cede el turno antes de cada intento.',
    },
    {
      tipo: 'precede',
      desde: 'vaciar',
      hacia: 'sumar/leer',
      explicacion: 'Primero se tiran las copias y después se lee.',
      cita: causalidad,
    },
    {
      tipo: 'alimenta',
      desde: 'sumar/leer',
      hacia: 'sumar/escribir',
      explicacion: 'Se escribe lo leído más uno.',
    },
    {
      tipo: 'precede',
      desde: 'sumar/escribir',
      hacia: 'soltar/barrera',
      explicacion: 'La barrera se ocupa de esta escritura.',
      cita: causalidad,
    },
    {
      tipo: 'precede',
      desde: 'soltar/barrera',
      hacia: 'soltar/errores',
      explicacion: 'Van siempre juntas.',
    },
    {
      tipo: 'precede',
      desde: 'soltar/errores',
      hacia: 'soltar/escribir',
      explicacion: 'Y solo después se suelta el cerrojo.',
    },
    {
      tipo: 'precede',
      desde: 'soltar/escribir',
      hacia: 'fin',
      explicacion: 'Ya no queda nada por hacer.',
    },
  ],
  recorridos: [
    {
      id: 'el-cerrojo-libre',
      titulo: 'Con el cerrojo libre',
      pasos: [
        { pieza: 'coger/cas', texto: 'Había un 0. Ahora hay un 1, y es nuestro.' },
        { pieza: 'vaciar', texto: 'Fuera todo lo que hubiera en la L1.' },
        { pieza: 'sumar/leer', texto: 'El total viene de la L2.' },
        { pieza: 'sumar/escribir', texto: 'Se escribe uno más.' },
        { pieza: 'soltar/barrera', texto: 'Se espera a que lo pueda ver toda la GPU.' },
        { pieza: 'soltar/escribir', texto: 'Y se suelta.' },
      ],
    },
    {
      id: 'el-cerrojo-ocupado',
      titulo: 'Con el cerrojo ocupado',
      pasos: [
        { pieza: 'coger/cas', texto: 'Había un 1. No cambia nada.' },
        { pieza: 'vaciar', texto: 'La L1 se tira igual, aunque no se vaya a leer.' },
        { pieza: 'coger/otra-vez', texto: 'Vuelta al principio.' },
        { pieza: 'coger/yield', texto: 'Se deja pasar a otros carriles y se prueba otra vez.' },
      ],
    },
  ],
  fuentes: [tabla, sincroniza, causalidad],
};

export default diseccion;
