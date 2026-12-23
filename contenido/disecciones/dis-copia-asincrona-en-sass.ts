import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const UTILES = '17-2026-nvidia-cuda-binary-utilities-13-5';
const tabla = { recurso: UTILES, lugar: '§4.2, tabla 7' };
const guia = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar });
const ptx = (lugar: string) => ({ recurso: '17-2026-nvidia-ptx-isa-9-5', lugar });

const texto = `0040  SHF.L.U32 R7, R4, 0x4, RZ ;
0050  IMAD.WIDE R2, R4.reuse, R5, c[0x0][0x160] ;
0060  IADD3 R0, -R4, 0xff, RZ ;
0070  IMAD.WIDE R4, R4, R5, c[0x0][0x168] ;
0080  LDGSTS.E.BYPASS.128 [R7], [R2.64] ;
0090  LDGDEPBAR ;
00a0  DEPBAR.LE SB0, 0x0 ;
00b0  BAR.SYNC.DEFER_BLOCKING 0x0 ;
00c0  LDS.128 R8, [R0.X16] ;
00d0  STG.E.128 [R4.64], R8 ;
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
  id: 'dis-copia-asincrona-en-sass',
  titulo: 'La copia asíncrona, en SASS',
  pregunta: '¿En qué línea empieza la copia, y en cuál se espera a que acabe?',
  gramatica: 'asm',
  texto,
  seLee:
    'Calcula de dónde se copia y adónde. Lanza la copia sin esperarla. Cierra el lote, espera a que hayan llegado todos los que lleva lanzados y después espera al resto del bloque. Entonces ya se puede leer.',
  tramos: {
    direcciones: [desde(1, 4)],
    copia: [desde(5)],
    'copia/nombre': [trozo(5, 'LDGSTS')],
    'copia/l1': [trozo(5, 'BYPASS')],
    'copia/tamano': [trozo(5, '128')],
    'copia/destino': [trozo(5, '[R7]')],
    'copia/origen': [trozo(5, '[R2.64]')],
    lote: [desde(6)],
    'espera-propia': [desde(7)],
    'espera-propia/cuantos': [trozo(7, '0x0')],
    'espera-de-todos': [desde(8)],
    lectura: [desde(9)],
    salida: [desde(10)],
  },
  piezas: [
    {
      id: 'direcciones',
      padre: null,
      nombre: 'Las direcciones',
      categoria: 'observacion',
      queEs:
        'Calculan el sitio de la compartida (`R7`), el de la global (`R2` y `R3`), el que se leerá al final (`R0`) y el del resultado (`R4` y `R5`).',
      porQue: 'Una dirección de la memoria compartida cabe en un registro. Las de la global ocupan dos.',
      sinElla: 'La copia no sabría de dónde leer ni adónde escribir.',
      cita: tabla,
    },
    {
      id: 'copia',
      padre: null,
      nombre: 'La copia',
      categoria: 'observacion',
      queEs: 'Lanza la copia de 16 bytes y sigue. No hay ningún registro donde se vaya a dejar el dato.',
      porQue: 'En la versión de siempre son dos instrucciones, `LDG` a cuatro registros y `STS` desde ellos.',
      sinElla: 'Los cuatro registros estarían ocupados desde que se pide el dato hasta que se escribe.',
      termino: 'copia-asincrona',
      cita: tabla,
    },
    {
      id: 'copia/nombre',
      padre: 'copia',
      nombre: '`LDGSTS`',
      categoria: 'observacion',
      queEs: '`LDG`, leer de la global, y `STS`, escribir en la compartida, en una sola palabra.',
      porQue: 'En PTX se llama `cp.async`, y en CUDA, `__pipeline_memcpy_async`.',
      cita: ptx('§9.7.10.28.3.1'),
    },
    {
      id: 'copia/l1',
      padre: 'copia',
      nombre: '`BYPASS`',
      categoria: 'observacion',
      queEs: 'El dato no se guarda en la L1.',
      porQue: 'Va a estar en la compartida, que está al lado, así que dos copias serían un gasto.',
      detalle: ['Solo pasa con 16 bytes. Las copias de 4 y de 8 dejan también una en la L1.'],
      cita: guia('§4.13.1'),
    },
    {
      id: 'copia/tamano',
      padre: 'copia',
      nombre: '`128`',
      categoria: 'observacion',
      queEs: 'Los bits que copia cada hilo. Son 16 bytes, un `float4`.',
      porQue: 'Puede copiar 4, 8 o 16 bytes. Con 16 hacen falta menos instrucciones.',
      cita: ptx('§9.7.10.28.3.1'),
    },
    {
      id: 'copia/destino',
      padre: 'copia',
      nombre: '`[R7]`',
      categoria: 'observacion',
      queEs: 'Adónde va, en la memoria compartida.',
      porQue: 'Cada hilo escribe en su sitio, `hoja[t]`.',
    },
    {
      id: 'copia/origen',
      padre: 'copia',
      nombre: '`[R2.64]`',
      categoria: 'observacion',
      queEs: 'De dónde viene, en la memoria global.',
      porQue: 'El `.64` dice que la dirección está en `R2` y `R3` juntos.',
    },
    {
      id: 'lote',
      padre: null,
      nombre: 'Cerrar el lote',
      categoria: 'observacion',
      queEs: 'Mete en un lote las copias que se han lanzado hasta aquí. Es `__pipeline_commit()`.',
      porQue: 'Con lotes se puede esperar a los antiguos y dejar que los últimos sigan de camino.',
      sinElla: 'No habría manera de decir a qué copias se espera.',
      cita: ptx('§9.7.10.28.3.2'),
    },
    {
      id: 'espera-propia',
      padre: null,
      nombre: 'Esperar a las copias propias',
      categoria: 'observacion',
      queEs: 'Se queda aquí hasta que no hay ningún lote de camino. Es `__pipeline_wait_prior(0)`.',
      porQue: 'El hilo sabe así que lo que ha pedido él ya está en su sitio.',
      detalle: ['De lo que han pedido los otros hilos no dice nada.'],
      cita: tabla,
    },
    {
      id: 'espera-propia/cuantos',
      padre: 'espera-propia',
      nombre: '`0x0`',
      categoria: 'observacion',
      queEs: 'Los lotes que se admite que falten.',
      porQue: 'Con un 1 se espera a todos menos al último, que es lo que hace falta para ir por delante.',
    },
    {
      id: 'espera-de-todos',
      padre: null,
      nombre: 'Esperar al bloque',
      categoria: 'observacion',
      queEs: 'Es `__syncthreads()`.',
      porQue: 'El hilo va a leer `hoja[255 - t]`, que lo ha traído otro.',
      sinElla: 'Leería lo que hubiera en ese sitio, quizá de otro bloque.',
      termino: 'barrera-de-bloque',
      cita: tabla,
    },
    {
      id: 'lectura',
      padre: null,
      nombre: 'Leer de la compartida',
      categoria: 'observacion',
      queEs: 'Trae 16 bytes a `R8`, `R9`, `R10` y `R11`.',
      porQue: 'Es la primera vez que el dato pasa por un registro.',
      cita: tabla,
    },
    {
      id: 'salida',
      padre: null,
      nombre: 'Guardar el resultado',
      categoria: 'observacion',
      queEs: 'Escribe esos 16 bytes en la memoria global.',
      porQue: 'Para volver a la global no hay copia asíncrona. Tiene que pasar por los registros.',
      cita: guia('§4.13.1'),
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'direcciones',
      hacia: 'copia',
      explicacion: 'De ahí salen `R7` y `R2`.',
    },
    {
      tipo: 'precede',
      desde: 'copia',
      hacia: 'lote',
      explicacion: 'Primero se lanza y después se cierra el lote. Entre las dos no se espera a nada.',
    },
    {
      tipo: 'espera',
      desde: 'espera-propia',
      hacia: 'copia',
      explicacion: 'Aquí se queda el hilo hasta que la copia ha terminado.',
    },
    {
      tipo: 'necesita',
      desde: 'espera-propia',
      hacia: 'lote',
      explicacion: 'Cuenta lotes, así que antes hay que haberlos cerrado.',
    },
    {
      tipo: 'precede',
      desde: 'espera-propia',
      hacia: 'espera-de-todos',
      explicacion: 'Cada hilo comprueba lo suyo y luego se reúnen. Al revés no valdría.',
    },
    {
      tipo: 'necesita',
      desde: 'lectura',
      hacia: 'espera-de-todos',
      explicacion: 'Lee lo que ha copiado otro hilo.',
    },
    {
      tipo: 'alimenta',
      desde: 'lectura',
      hacia: 'salida',
      explicacion: 'Los cuatro registros que llena una los guarda la otra.',
    },
    {
      tipo: 'alimenta',
      desde: 'copia/origen',
      hacia: 'copia/destino',
      explicacion: 'Los 16 bytes van de un sitio al otro sin parar en ningún registro.',
    },
    {
      tipo: 'necesita',
      desde: 'copia/nombre',
      hacia: 'direcciones',
      explicacion:
        'Une una lectura y una escritura, así que lleva las dos direcciones en la misma instrucción.',
    },
    {
      tipo: 'controla',
      desde: 'copia/tamano',
      hacia: 'copia/l1',
      explicacion: 'El dato se salta la L1 porque la copia es de 16 bytes. Con 4 o con 8 pasaría por ella.',
    },
    {
      tipo: 'controla',
      desde: 'espera-propia/cuantos',
      hacia: 'espera-propia',
      explicacion: 'Dice cuántos lotes pueden seguir de camino sin que el hilo espere.',
    },
  ],
  recorridos: [
    {
      id: 'los-dieciseis-bytes',
      titulo: 'El viaje de 16 bytes',
      pasos: [
        { pieza: 'copia', texto: 'Salen de la memoria global. El hilo ya está en la línea siguiente.' },
        { pieza: 'espera-propia', texto: 'Se comprueba que han llegado a la compartida.' },
        { pieza: 'espera-de-todos', texto: 'Y que han llegado los de los otros 255 hilos.' },
        { pieza: 'lectura', texto: 'Otro hilo los lee y pasan por primera vez por un registro.' },
        { pieza: 'salida', texto: 'Vuelven a la memoria global, en otro sitio.' },
      ],
    },
  ],
  fuentes: [tabla, guia('§4.13.1'), ptx('§9.7.10.28.3')],
};

export default diseccion;
