import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const PSABI = 'system-v-2025-amd64-psabi';

const texto = `117f: e8 2c 01 00 00  call 12b0 <avanza>
1184: f3 0f 10 44 24 14  movss 0x14(%rsp),%xmm0
`;

const diseccion: Diseccion = {
  id: 'dis-llamada-a-avanza',
  titulo: 'Cinco bytes que llaman a `avanza`',
  pregunta: '¿Dónde pone en estos cinco bytes que hay que ir a `12b0`?',
  gramatica: 'asm',
  texto,
  seLee:
    'En la dirección 117f hay una llamada. Salta a trescientos bytes más allá de la instrucción siguiente, que está en 1184, y eso es 12b0, donde empieza avanza.',
  tramos: {
    aqui: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 6 }],
    bytes: [{ linea: 1, columna: 7, lineaFinal: 1, columnaFinal: 21 }],
    'bytes/orden': [{ linea: 1, columna: 7, lineaFinal: 1, columnaFinal: 9 }],
    'bytes/distancia': [{ linea: 1, columna: 10, lineaFinal: 1, columnaFinal: 21 }],
    lectura: [{ linea: 1, columna: 23, lineaFinal: 1, columnaFinal: 41 }],
    'lectura/destino': [{ linea: 1, columna: 28, lineaFinal: 1, columnaFinal: 32 }],
    'lectura/nombre': [{ linea: 1, columna: 33, lineaFinal: 1, columnaFinal: 41 }],
    siguiente: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 6 }],
  },
  piezas: [
    {
      id: 'aqui',
      padre: null,
      nombre: 'Dónde está',
      categoria: 'observacion',
      queEs: 'La dirección del primer byte de la instrucción, en hexadecimal.',
      porQue: 'La escribe `objdump` para orientarte. En el archivo no está.',
      detalle: [
        'Se cuenta desde donde se cargue el programa. Si se carga en `555555554000`, la llamada estará en `55555555517f`.',
      ],
    },
    {
      id: 'bytes',
      padre: null,
      nombre: 'Los bytes',
      categoria: 'implementacion',
      queEs: 'Lo que hay de verdad en el archivo y lo que lee el procesador.',
      porQue: 'Todo lo demás de la línea se puede volver a calcular a partir de ellos.',
      termino: 'codigo-maquina',
    },
    {
      id: 'bytes/orden',
      padre: 'bytes',
      nombre: '`e8`',
      ingles: 'opcode',
      categoria: 'implementacion',
      queEs: 'La orden de guardar en la pila la dirección de la instrucción siguiente y saltar.',
      porQue: 'Con este byte el procesador sabe que los cuatro siguientes son una distancia.',
      sinElla: 'Los otros cuatro bytes se leerían como otra instrucción.',
      termino: 'codigo-de-operacion',
    },
    {
      id: 'bytes/distancia',
      padre: 'bytes',
      nombre: '`2c 01 00 00`',
      categoria: 'abi',
      queEs: 'Un entero de 32 bits con signo y con el byte pequeño delante, `0000012c`. Son 300.',
      porQue: 'El compilador dejó aquí cuatro ceros y el enlazador los ha rellenado.',
      sinElla: 'Con los ceros, la llamada iría a la instrucción siguiente, la `1184`.',
      detalle: ['Al ser una distancia, no cambia aunque el programa se cargue en otra dirección.'],
      cita: { recurso: PSABI, lugar: '§4.4.1, tabla 4.9' },
    },
    {
      id: 'lectura',
      padre: null,
      nombre: 'La instrucción leída',
      categoria: 'observacion',
      queEs: 'Los mismos cinco bytes, traducidos por el desensamblador.',
      porQue: 'Nadie lee cómodamente `e8 2c 01 00 00`.',
      termino: 'desensamblador',
    },
    {
      id: 'lectura/destino',
      padre: 'lectura',
      nombre: 'El destino',
      categoria: 'observacion',
      queEs: '`12b0`, una dirección que no aparece en los bytes.',
      porQue: '`objdump` ha hecho la suma por ti, `1184` más `12c`.',
    },
    {
      id: 'lectura/nombre',
      padre: 'lectura',
      nombre: 'El nombre',
      categoria: 'observacion',
      queEs: 'Lo que hay en esa dirección, según la lista de nombres del ejecutable.',
      porQue:
        'La lista va aparte del código y se puede borrar con `strip`. El programa funciona igual y aquí ya no pone nada.',
    },
    {
      id: 'siguiente',
      padre: null,
      nombre: 'La instrucción siguiente',
      categoria: 'implementacion',
      queEs: 'Desde aquí se mide la distancia, y aquí se volverá cuando `avanza` termine.',
      porQue:
        'Cuando el procesador ejecuta la llamada ya ha pasado por encima de sus cinco bytes, y su contador de programa apunta a esta.',
      sinElla: 'No habría desde dónde contar, ni adónde volver.',
      termino: 'contador-de-programa',
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'bytes/distancia',
      hacia: 'siguiente',
      explicacion: 'La distancia se cuenta desde `1184`, y no desde `117f`.',
    },
    {
      tipo: 'necesita',
      desde: 'bytes/distancia',
      hacia: 'bytes/orden',
      explicacion: 'Detrás de otro byte, estos cuatro querrían decir otra cosa.',
    },
    {
      tipo: 'transforma',
      desde: 'bytes/distancia',
      hacia: 'lectura/destino',
      explicacion: '`1184` + `12c` = `12b0`.',
    },
    {
      tipo: 'describe',
      desde: 'lectura/nombre',
      hacia: 'lectura/destino',
      explicacion: 'En `12b0` empieza la función `avanza`.',
    },
    {
      tipo: 'equivale',
      desde: 'lectura',
      hacia: 'bytes',
      explicacion: 'Dicen lo mismo. Una es para las personas y los otros para el procesador.',
    },
    {
      tipo: 'precede',
      desde: 'aqui',
      hacia: 'siguiente',
      explicacion: 'Hay cinco bytes de una a otra, uno de la orden y cuatro de la distancia.',
    },
  ],
  recorridos: [
    {
      id: 'ejecutarla',
      titulo: 'Lo que hace el procesador con esta línea',
      pasos: [
        { pieza: 'bytes/orden', texto: 'Lee `e8` y sabe que la instrucción mide cinco bytes.' },
        {
          pieza: 'siguiente',
          texto: 'Su contador de programa pasa a `1184`, y guarda ese número en la pila.',
        },
        { pieza: 'bytes/distancia', texto: 'Lee los otros cuatro bytes, 300, y se los suma.' },
        {
          pieza: 'lectura/destino',
          texto: 'El contador queda en `12b0`. La próxima instrucción será la primera de `avanza`.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: PSABI, lugar: '§4.4.1, tabla 4.9' }],
};

export default diseccion;
