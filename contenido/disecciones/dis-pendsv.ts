import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const ARM = 'arm-2010-cortex-m4-dgug';
const AAPCS = 'arm-2026-aapcs32';
const MEM = 'memfault-2020-cortex-m-rtos-context-switch';

/** Las instrucciones son las de ejemplos/rtos-por-dentro/pendsv/cambio.s, sin comentarios ni directivas. */
const texto = `SVC_Handler:
    ldr   r3, =actual
    b     cargar

PendSV_Handler:
    mrs   r0, psp
    stmdb r0!, {r4-r11, lr}
    ldr   r3, =actual
    ldr   r2, [r3]
    str   r0, [r2]
    bl    elegir
    ldr   r3, =actual
cargar:
    ldr   r2, [r3]
    ldr   r0, [r2]
    ldmia r0!, {r4-r11, lr}
    msr   psp, r0
    bx    lr
`;

const diseccion: Diseccion = {
  id: 'dis-pendsv',
  titulo: 'El cambio de tarea en un Cortex-M4',
  pregunta: '¿Qué guarda este código y qué da ya por guardado?',
  gramatica: 'asm',
  texto,
  seLee:
    'Lee dónde está la pila de la tarea, guarda encima los registros que el procesador no ha guardado y apunta la dirección en su ficha. Pregunta quién va ahora. Lee en la otra ficha dónde está su pila, carga sus registros, señala esa pila y termina la excepción.',
  tramos: {
    arranque: [{ linea: 1, columna: 1, lineaFinal: 3, columnaFinal: 17 }],
    guardar: [{ linea: 6, columna: 5, lineaFinal: 10, columnaFinal: 19 }],
    'guardar/psp': [{ linea: 6, columna: 5, lineaFinal: 6, columnaFinal: 18 }],
    'guardar/stmdb': [{ linea: 7, columna: 5, lineaFinal: 7, columnaFinal: 28 }],
    'guardar/lista': [{ linea: 7, columna: 16, lineaFinal: 7, columnaFinal: 28 }],
    'guardar/ficha': [{ linea: 8, columna: 5, lineaFinal: 10, columnaFinal: 19 }],
    'guardar/ficha/direccion': [{ linea: 8, columna: 5, lineaFinal: 8, columnaFinal: 22 }],
    decidir: [{ linea: 11, columna: 5, lineaFinal: 11, columnaFinal: 17 }],
    recuperar: [{ linea: 12, columna: 5, lineaFinal: 18, columnaFinal: 13 }],
    'recuperar/ficha': [{ linea: 14, columna: 5, lineaFinal: 15, columnaFinal: 19 }],
    'recuperar/ldmia': [{ linea: 16, columna: 5, lineaFinal: 16, columnaFinal: 28 }],
    'recuperar/psp': [{ linea: 17, columna: 5, lineaFinal: 17, columnaFinal: 18 }],
    'recuperar/salir': [{ linea: 18, columna: 5, lineaFinal: 18, columnaFinal: 13 }],
  },
  piezas: [
    {
      id: 'arranque',
      padre: null,
      nombre: '`SVC_Handler`',
      categoria: 'implementacion',
      queEs: 'El manejador que pone en marcha la primera tarea. Lo provoca `main` con la instrucción `svc`.',
      porQue:
        'Para la primera tarea hay que cargar y no hay nada que guardar, así que entra por la mitad del cambio.',
      detalle: [
        'Aquí se llega a todas las tareas saliendo de una excepción, porque es el procesador quien saca las ocho palabras del final. Por eso `main` no llama a la primera como a una función.',
      ],
    },
    {
      id: 'guardar',
      padre: null,
      nombre: 'Guardar la que se va',
      categoria: 'implementacion',
      queEs: 'Cinco instrucciones que dejan la tarea entera en su pila y su pila apuntada en su ficha.',
      porQue:
        'Cuando empieza este código, ocho palabras ya están en la pila de la tarea. Faltan los registros que el procesador no toca.',
    },
    {
      id: 'guardar/psp',
      padre: 'guardar',
      nombre: '`mrs r0, psp`',
      categoria: 'implementacion',
      queEs: 'Copia en R0 el puntero de pila de las tareas.',
      porQue:
        'El manejador usa la otra pila, la del MSP, así que `push` no serviría para escribir en la de la tarea. `mrs` lee los registros especiales, que las demás instrucciones no pueden nombrar.',
      termino: 'puntero-de-pila',
      cita: { recurso: ARM, lugar: '§2.1.3' },
    },
    {
      id: 'guardar/stmdb',
      padre: 'guardar',
      nombre: '`stmdb r0!, {r4-r11, lr}`',
      categoria: 'implementacion',
      queEs: 'Guarda nueve registros seguidos por debajo de R0 y deja R0 en el último.',
      porQue:
        'Hace de una vez lo que harían nueve `push`, en una pila que no es la del manejador. *db* viene de *decrement before*, «baja antes de escribir».',
      sinElla:
        'La tarea que entra machaca los registros de la que sale. Es el fallo de `olvida.s`, en otro procesador.',
    },
    {
      id: 'guardar/lista',
      padre: 'guardar/stmdb',
      nombre: '`{r4-r11, lr}`',
      categoria: 'abi',
      queEs: 'Los ocho registros que una función de C debe conservar, y LR.',
      porQue:
        'R0 a R3, R12, LR, PC y xPSR de la tarea ya los apiló el procesador. El LR de aquí es otro, el `EXC_RETURN` de esta excepción.',
      detalle: [
        'Guardar LR hace falta cuando unas tareas usan coma flotante y otras no, porque su valor dice cuántas palabras apiló el procesador. En este programa ninguna la usa y siempre vale `0xFFFFFFFD`.',
      ],
      cita: { recurso: AAPCS, lugar: '§6.1.1' },
    },
    {
      id: 'guardar/ficha',
      padre: 'guardar',
      nombre: '`actual->cima = r0`',
      categoria: 'implementacion',
      queEs:
        'Tres instrucciones que buscan la ficha de la tarea que tiene el procesador y escriben en ella dónde acaba su pila.',
      porQue: 'La cima está al principio de la ficha para que llegar a ella no necesite ninguna suma.',
      sinElla: 'La próxima vez, la tarea vuelve a donde estaba en un cambio anterior.',
    },
    {
      id: 'guardar/ficha/direccion',
      padre: 'guardar/ficha',
      nombre: '`ldr r3, =actual`',
      categoria: 'implementacion',
      queEs: 'Pone en R3 la dirección de la variable `actual`.',
      porQue:
        'Una dirección tiene 32 bits y no cabe entera dentro de la instrucción. El ensamblador la deja en una palabra detrás del código, y la instrucción la lee de ahí.',
      detalle: [
        'En la traza sale como `ldr r3, [pc, #0x18]`. Es la misma línea: esa palabra está 24 bytes más allá del punto que marca el PC.',
      ],
    },
    {
      id: 'decidir',
      padre: null,
      nombre: '`bl elegir`',
      categoria: 'implementacion',
      queEs: 'Llama a la función de C que cambia el valor de `actual`.',
      porQue:
        'Elegir es lo único que cambia de un RTOS a otro y conviene escribirlo en C. El resto de estas líneas no sabe nada de prioridades.',
      sinElla: 'Guarda y carga la misma tarea.',
      detalle: [
        '`elegir` puede machacar R0 a R3, y por eso después se vuelve a cargar la dirección de `actual`. También machaca LR, que ya está a salvo.',
      ],
      termino: 'planificador',
    },
    {
      id: 'recuperar',
      padre: null,
      nombre: 'Cargar la que llega',
      categoria: 'implementacion',
      queEs: 'Las mismas operaciones que al guardar, en orden inverso y con la ficha de otra tarea.',
      porQue: 'La tarea que llega se fue por estas mismas líneas, o nació con una pila que lo imita.',
    },
    {
      id: 'recuperar/ficha',
      padre: 'recuperar',
      nombre: '`r0 = actual->cima`',
      categoria: 'implementacion',
      queEs: 'Lee de la ficha nueva dónde se quedó su pila.',
      porQue: 'Es lo único que hay que saber de una tarea para retomarla.',
    },
    {
      id: 'recuperar/ldmia',
      padre: 'recuperar',
      nombre: '`ldmia r0!, {r4-r11, lr}`',
      categoria: 'implementacion',
      queEs:
        'Carga los nueve registros y deja R0 detrás de ellos, en las ocho palabras del procesador. *ia* viene de *increment after*, «sube después de leer».',
      porQue: 'Deshace el `stmdb` con el que esa tarea se fue.',
      sinElla: 'La tarea que llega sigue con los registros de la que sale.',
    },
    {
      id: 'recuperar/psp',
      padre: 'recuperar',
      nombre: '`msr psp, r0`',
      categoria: 'implementacion',
      queEs: 'Señala la pila de la tarea que llega.',
      porQue: 'El procesador va a sacar ocho palabras de donde diga el PSP.',
      sinElla: 'Se cargan los registros de una tarea y se vuelve a la instrucción de la otra.',
      termino: 'puntero-de-pila',
    },
    {
      id: 'recuperar/salir',
      padre: 'recuperar',
      nombre: '`bx lr`',
      categoria: 'implementacion',
      queEs:
        'Carga en el PC un `EXC_RETURN`, que el procesador reconoce como la orden de terminar la excepción.',
      porQue: 'Es la salida normal de cualquier manejador, y aquí hace la otra mitad del cambio.',
      sinElla: 'El manejador no termina.',
      detalle: [
        'El valor `0xFFFFFFFD` significa «vuelve al modo de las tareas y saca el estado de la pila del PSP».',
      ],
      cita: { recurso: ARM, lugar: 'tabla 2-17, p. 2-28' },
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'guardar/psp',
      hacia: 'guardar/stmdb',
      explicacion: 'Le dice a partir de qué dirección escribir.',
    },
    {
      tipo: 'describe',
      desde: 'guardar/lista',
      hacia: 'guardar/stmdb',
      explicacion: 'Qué registros viajan. Se guardan por orden de número, el menor en la dirección más baja.',
    },
    {
      tipo: 'precede',
      desde: 'guardar/stmdb',
      hacia: 'decidir',
      explicacion:
        '`elegir` es una función de C y necesita registros. Los de la tarea tienen que estar ya a salvo.',
    },
    {
      tipo: 'alimenta',
      desde: 'guardar/stmdb',
      hacia: 'guardar/ficha',
      explicacion: 'R0 ha quedado en la última palabra escrita, y esa es la dirección que se apunta.',
    },
    {
      tipo: 'apunta',
      desde: 'guardar/ficha/direccion',
      hacia: 'decidir',
      explicacion:
        'Lleva a la variable que `elegir` va a cambiar. La dirección es la misma antes y después, y lo que hay en ella no.',
    },
    {
      tipo: 'controla',
      desde: 'decidir',
      hacia: 'recuperar/ficha',
      explicacion: 'Entre una lectura de `actual` y la otra, `elegir` ha cambiado a quién señala.',
    },
    {
      tipo: 'copia',
      desde: 'recuperar/ldmia',
      hacia: 'guardar/stmdb',
      explicacion: 'Lee lo que esta misma instrucción guardó cuando la tarea que llega se fue.',
    },
    {
      tipo: 'alimenta',
      desde: 'recuperar/ficha',
      hacia: 'recuperar/ldmia',
      explicacion: 'La cima de la pila nueva.',
    },
    {
      tipo: 'alimenta',
      desde: 'recuperar/ldmia',
      hacia: 'recuperar/psp',
      explicacion: 'Después de cargar nueve palabras, R0 señala justo las ocho que faltan.',
    },
    {
      tipo: 'necesita',
      desde: 'recuperar/salir',
      hacia: 'recuperar/ldmia',
      explicacion: 'El LR que se usa para salir es el que se acaba de cargar.',
    },
    {
      tipo: 'necesita',
      desde: 'recuperar/salir',
      hacia: 'recuperar/psp',
      explicacion: 'Las ocho palabras del final salen de donde señale el PSP.',
    },
    {
      tipo: 'controla',
      desde: 'arranque',
      hacia: 'recuperar',
      explicacion: 'Salta a `cargar` con R3 listo, como si acabara de volver de `elegir`.',
    },
  ],
  recorridos: [
    {
      id: 'sale-a-entra-b',
      titulo: 'Sale `tarea_a`, entra `tarea_b`',
      pasos: [
        {
          pieza: 'guardar/psp',
          texto: 'R0 vale `200000f8`, donde el procesador acaba de dejar ocho palabras de `tarea_a`.',
        },
        {
          pieza: 'guardar/stmdb',
          texto: 'R0 baja a `200000d4`. En los 36 bytes de en medio están ahora R4 a R11 y LR.',
        },
        {
          pieza: 'guardar/ficha',
          texto:
            '`200000d4` queda escrito en la ficha de `tarea_a`. La tarea ya no necesita ningún registro.',
        },
        { pieza: 'decidir', texto: '`actual` señalaba la primera ficha y ahora señala la segunda.' },
        { pieza: 'recuperar/ficha', texto: 'La segunda ficha dice `200001d4`.' },
        {
          pieza: 'recuperar/ldmia',
          texto: 'R4 pasa de `aaaa0004` a `bbbb0004`, y con él los otros siete. R0 sube a `200001f8`.',
        },
        { pieza: 'recuperar/psp', texto: 'El PSP pasa a la pila de `tarea_b`.' },
        {
          pieza: 'recuperar/salir',
          texto:
            'El procesador saca ocho palabras. El PC que encuentra es `08000182`, en el bucle de `tarea_b`.',
        },
      ],
    },
  ],
  fuentes: [
    { recurso: ARM, lugar: '§2.1.3, §2.3.7 y tabla 2-17' },
    { recurso: MEM, lugar: '«Context Switching»' },
  ],
};

export default diseccion;
