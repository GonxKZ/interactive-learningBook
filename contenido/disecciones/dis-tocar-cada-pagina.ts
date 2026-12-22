import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const MMAP = '03-especificacion-2025-man-man2_mmap';

const diseccion: Diseccion = {
  id: 'dis-tocar-cada-pagina',
  titulo: 'Leer un byte de cada página, símbolo a símbolo',
  pregunta: '¿Cómo consigue esta línea tocar mil páginas leyendo solo mil bytes?',
  gramatica: 'c',
  texto: 'for (int i = 0; i < PAGINAS; i++) (void)p[i * 4096];\n',
  seLee:
    'Para cada `i` desde 0 hasta antes de `PAGINAS`, lee el byte que está `i` veces 4096 posiciones después de `p`, y no hagas nada con él.',
  tramos: {
    bucle: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 34 }],
    'bucle/cuantas': [{ linea: 1, columna: 21, lineaFinal: 1, columnaFinal: 28 }],
    lectura: [{ linea: 1, columna: 35, lineaFinal: 1, columnaFinal: 53 }],
    'lectura/descartar': [{ linea: 1, columna: 35, lineaFinal: 1, columnaFinal: 41 }],
    'lectura/base': [{ linea: 1, columna: 41, lineaFinal: 1, columnaFinal: 42 }],
    'lectura/corchetes': [
      { linea: 1, columna: 42, lineaFinal: 1, columnaFinal: 43 },
      { linea: 1, columna: 51, lineaFinal: 1, columnaFinal: 52 },
    ],
    'lectura/distancia': [{ linea: 1, columna: 43, lineaFinal: 1, columnaFinal: 51 }],
    'lectura/distancia/pagina': [{ linea: 1, columna: 47, lineaFinal: 1, columnaFinal: 51 }],
  },
  piezas: [
    {
      id: 'bucle',
      padre: null,
      nombre: 'El `for`',
      categoria: 'norma',
      queEs: 'Da una vuelta por página, con `i` valiendo 0, 1, 2 y así hasta 999.',
      porQue: 'Cada página tiene su propia entrada en la tabla, y solo se rellena si alguien la toca.',
      sinElla: 'Se leería la primera página y las otras 999 seguirían sin marco.',
    },
    {
      id: 'bucle/cuantas',
      padre: 'bucle',
      nombre: '`PAGINAS`',
      categoria: 'norma',
      queEs: 'Una constante del programa, mil.',
      porQue:
        'Como `i` empieza en 0, la última página es la 999. Leer en `p[1000 * 4096]` ya sería fuera de la región.',
    },
    {
      id: 'lectura',
      padre: null,
      nombre: 'La lectura',
      categoria: 'norma',
      queEs: 'Trae un byte de la memoria.',
      porQue:
        'Basta un byte. La MMU traduce páginas enteras, y el fallo ocurre igual si se lee uno que si se leen los 4096.',
      sinElla: 'El bucle daría sus vueltas sin tocar la región, y no habría ningún fallo.',
    },
    {
      id: 'lectura/descartar',
      padre: 'lectura',
      nombre: '`(void)`',
      categoria: 'norma',
      queEs: 'Dice que el valor leído no le interesa a nadie.',
      porQue:
        'Con las opciones de aviso puestas, el compilador se queja de un valor que se calcula y se tira.',
      detalle: [
        'No quita la lectura. La lectura se hace porque `p` está declarada con `volatile`, que obliga al compilador a respetar todos los accesos.',
      ],
    },
    {
      id: 'lectura/base',
      padre: 'lectura',
      nombre: '`p`',
      categoria: 'implementacion',
      queEs: 'La dirección donde empieza la región, la que dio `mmap`.',
      porQue:
        '`mmap` devuelve un `void *`, y con él no se puede contar porque no dice cuánto mide cada cosa. Al guardarlo en un `volatile char *`, cada paso es un byte.',
      sinElla: 'No habría desde dónde contar.',
      detalle: [
        'Si `p` fuera un `int *`, `p[4096]` estaría 4096 enteros más allá, que son cuatro páginas, y el bucle tocaría una de cada cuatro.',
      ],
      termino: 'direccion-virtual',
      cita: { recurso: MMAP, lugar: 'SYNOPSIS y RETURN VALUE' },
    },
    {
      id: 'lectura/corchetes',
      padre: 'lectura',
      nombre: 'Los corchetes',
      categoria: 'norma',
      queEs: 'Suman a `p` lo que hay dentro y leen en la dirección que sale.',
      porQue: '`p[n]` significa lo mismo que `*(p + n)`, y se lee mejor.',
      detalle: ['No comprueban nada. Si la suma cae fuera de la región, quien se entera es la MMU.'],
    },
    {
      id: 'lectura/distancia',
      padre: 'lectura',
      nombre: '`i * 4096`',
      categoria: 'norma',
      queEs: 'Cuántos bytes hay desde el principio de la región hasta el principio de la página `i`.',
      porQue: 'Las páginas van seguidas en el espacio de direcciones, aunque sus marcos estén repartidos.',
      detalle: [
        'Es una multiplicación de `int`. Con mil páginas da como mucho 4 091 904. A partir de 524 288 páginas ya no cabría, y por eso otros programas del capítulo escriben `4096L`.',
      ],
    },
    {
      id: 'lectura/distancia/pagina',
      padre: 'lectura/distancia',
      nombre: '`4096`',
      categoria: 'implementacion',
      queEs: 'Lo que mide una página en x86-64.',
      porQue:
        'Con un paso menor se tocaría varias veces la misma página, y con uno mayor se saltaría alguna.',
      detalle: [
        'En otras máquinas puede medir 16 o 64 KiB. Un programa que tenga que valer para todas lo pregunta con `sysconf(_SC_PAGESIZE)`.',
      ],
      termino: 'pagina',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'bucle/cuantas',
      hacia: 'bucle',
      explicacion: 'Decide cuántas vueltas da.',
    },
    {
      tipo: 'alimenta',
      desde: 'bucle',
      hacia: 'lectura/distancia',
      explicacion: 'Le da una `i` distinta en cada vuelta.',
    },
    {
      tipo: 'alimenta',
      desde: 'lectura/distancia/pagina',
      hacia: 'lectura/distancia',
      explicacion: 'Convierte un número de página en una cantidad de bytes.',
    },
    {
      tipo: 'alimenta',
      desde: 'lectura/distancia',
      hacia: 'lectura/corchetes',
      explicacion: 'Es lo que se suma.',
    },
    {
      tipo: 'apunta',
      desde: 'lectura/base',
      hacia: 'lectura',
      explicacion: 'De aquí sale la dirección de la primera página.',
    },
    {
      tipo: 'describe',
      desde: 'lectura/descartar',
      hacia: 'lectura',
      explicacion: 'Avisa de que el byte no se usa.',
    },
  ],
  recorridos: [
    {
      id: 'la-vuelta-tres',
      titulo: 'Qué pasa cuando `i` vale 3',
      pasos: [
        { pieza: 'bucle', texto: 'Es la cuarta vuelta, porque la primera fue la 0.' },
        { pieza: 'lectura/distancia', texto: '3 × 4096 son 12\u202F288 bytes.' },
        { pieza: 'lectura/base', texto: 'Se cuentan desde donde empieza la región.' },
        {
          pieza: 'lectura/corchetes',
          texto: 'Se lee allí. Es el primer byte de la página 3, que todavía no tiene marco.',
        },
        {
          pieza: 'lectura',
          texto: 'La MMU no encuentra la traducción y hay un fallo. Al volver, el byte es un cero.',
        },
        { pieza: 'lectura/descartar', texto: 'El cero se tira. Lo que queríamos era el fallo.' },
      ],
    },
  ],
  fuentes: [{ recurso: MMAP, lugar: 'DESCRIPTION y RETURN VALUE' }],
};

export default diseccion;
