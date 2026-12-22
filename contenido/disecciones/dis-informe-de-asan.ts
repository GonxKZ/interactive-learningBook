import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const texto = `==‹pid›==ERROR: AddressSanitizer: heap-buffer-overflow
on address 0x7c2ff67e0058 at pc 0x7ffff78bd2a9 bp 0x7fffffffd5d0 sp 0x7fffffffcd88
WRITE of size 26 at 0x7c2ff67e0058 thread T0
    #0 0x7ffff78bd2a8 in strcpy asan_interceptors.cpp:575
    #1 0x5555555552a3 in main apodo.c:7

0x7c2ff67e0058 is located 0 bytes after 24-byte region [0x7c2ff67e0040,0x7c2ff67e0058)
allocated by thread T0 here:
    #0 0x7ffff792b60f in malloc asan_malloc_linux.cpp:67
    #1 0x555555555265 in main apodo.c:6

Shadow bytes around the buggy address:
  0x7c2ff67dff80: 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00
=>0x7c2ff67e0000: fa fa 00 00 00 fa fa fa 00 00 00[fa]fa fa fa fa
  0x7c2ff67e0080: fa fa fa fa fa fa fa fa fa fa fa fa fa fa fa fa
`;

const diseccion: Diseccion = {
  id: 'dis-informe-de-asan',
  titulo: 'Las cuatro partes de un informe de AddressSanitizer',
  pregunta: '¿Qué línea se sale, por cuánto y de qué bloque?',
  gramatica: 'txt',
  texto,
  seLee:
    'En la línea 7 de `apodo.c`, `main` ha llamado a `strcpy`, que quería escribir 26 bytes. El primero que no cabe va justo detrás de un bloque de 24 que se pidió en la línea 6.',
  tramos: {
    que: [{ linea: 1, columna: 1, lineaFinal: 2, columnaFinal: 83 }],
    clase: [{ linea: 1, columna: 35, lineaFinal: 1, columnaFinal: 55 }],
    direccion: [
      { linea: 2, columna: 12, lineaFinal: 2, columnaFinal: 26 },
      { linea: 3, columna: 21, lineaFinal: 3, columnaFinal: 35 },
      { linea: 7, columna: 1, lineaFinal: 7, columnaFinal: 15 },
    ],
    registros: [{ linea: 2, columna: 27, lineaFinal: 2, columnaFinal: 83 }],
    acceso: [{ linea: 3, columna: 1, lineaFinal: 5, columnaFinal: 40 }],
    escribir: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 17 }],
    'en-strcpy': [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 58 }],
    'en-main': [{ linea: 5, columna: 5, lineaFinal: 5, columnaFinal: 40 }],
    bloque: [{ linea: 7, columna: 1, lineaFinal: 10, columnaFinal: 40 }],
    distancia: [{ linea: 7, columna: 27, lineaFinal: 7, columnaFinal: 55 }],
    region: [{ linea: 7, columna: 56, lineaFinal: 7, columnaFinal: 87 }],
    pedido: [{ linea: 8, columna: 1, lineaFinal: 10, columnaFinal: 40 }],
    mapa: [{ linea: 12, columna: 1, lineaFinal: 15, columnaFinal: 66 }],
    'los-24': [{ linea: 14, columna: 43, lineaFinal: 14, columnaFinal: 51 }],
    marcado: [{ linea: 14, columna: 51, lineaFinal: 14, columnaFinal: 55 }],
  },
  piezas: [
    {
      id: 'que',
      padre: null,
      nombre: 'Qué ha pasado',
      categoria: 'implementacion',
      queEs: 'Las dos primeras líneas. (ASan las escribe en una sola.)',
      porQue: 'Dicen la clase de error y la dirección a la que se quería llegar.',
    },
    {
      id: 'clase',
      padre: 'que',
      nombre: 'La clase de error',
      categoria: 'implementacion',
      queEs: 'Un acceso que se sale de un bloque del montón.',
      porQue:
        'ASan la deduce del valor de la sombra. Aquí ha encontrado un `fa`. Con un `fd` pondría `heap-use-after-free`.',
      sinElla: 'Habría que mirar el mapa del final para saber si el bloque era pequeño o ya no era tuyo.',
    },
    {
      id: 'direccion',
      padre: 'que',
      nombre: 'La dirección del error',
      categoria: 'observacion',
      queEs: 'El primer byte que no se puede tocar.',
      porQue: 'Sale tres veces, y es lo que une las cuatro partes del informe.',
      detalle: [
        '`strcpy` empezó a escribir 24 bytes antes, en el principio del bloque. ASan ha comprobado los 26 bytes de golpe y señala el primero que está mal.',
      ],
    },
    {
      id: 'registros',
      padre: 'que',
      nombre: 'Los registros',
      categoria: 'implementacion',
      queEs: 'La instrucción en la que estaba el programa y los dos punteros de la pila.',
      porQue: 'Solo hacen falta si vas a abrir el ejecutable con un desensamblador.',
    },
    {
      id: 'acceso',
      padre: null,
      nombre: 'Quién lo ha hecho',
      categoria: 'implementacion',
      queEs: 'El acceso y las llamadas por las que se llegó a él, de la más reciente a la primera.',
      porQue: 'Es lo que hay que leer para encontrar la línea.',
    },
    {
      id: 'escribir',
      padre: 'acceso',
      nombre: 'Escribir 26 bytes',
      categoria: 'implementacion',
      queEs: 'Era una escritura, y de 26 bytes.',
      porQue:
        'El tamaño da una pista de quién ha sido. Una variable suele medir 1, 2, 4 u 8 bytes, y un número raro como este apunta a una función que copia textos o bloques.',
      detalle: ['Son las 25 letras de «Reinas de los Siete Mares» y el cero final.'],
    },
    {
      id: 'en-strcpy',
      padre: 'acceso',
      nombre: 'El marco 0, dentro de `strcpy`',
      categoria: 'implementacion',
      queEs:
        'La función en la que saltó la comprobación. Es la `strcpy` de ASan, que sustituye a la de la biblioteca.',
      porQue:
        'ASan no puede vigilar por dentro una función que no ha compilado, así que trae la suya y comprueba el origen y el destino antes de copiar.',
      sinElla:
        'Los dos bytes de más se habrían escrito dentro de una biblioteca sin vigilar, y el informe no existiría.',
    },
    {
      id: 'en-main',
      padre: 'acceso',
      nombre: 'El marco 1, en tu código',
      categoria: 'observacion',
      queEs: 'La línea 7 de `apodo.c`, que es la que llama a `strcpy`.',
      porQue:
        'El primer marco que lleve el nombre de un archivo tuyo es casi siempre por el que hay que empezar.',
      sinElla: 'Solo sabrías que el error ha ocurrido en `strcpy`, que se llama desde muchos sitios.',
      detalle: ['Los nombres y los números de línea salen de la información que añade `-g`.'],
    },
    {
      id: 'bloque',
      padre: null,
      nombre: 'De qué bloque se salía',
      categoria: 'implementacion',
      queEs: 'Dónde está la dirección respecto al bloque más cercano, y dónde se pidió ese bloque.',
      porQue: 'El error suele estar en una de las dos líneas, la que escribe de más o la que pidió de menos.',
    },
    {
      id: 'distancia',
      padre: 'bloque',
      nombre: 'A cuánto está',
      categoria: 'observacion',
      queEs: 'Cero bytes después de un bloque de 24. O sea, justo el siguiente al último.',
      porQue:
        'Una distancia de 0 suele ser una cuenta mal hecha por poco, como olvidar el cero final. Una de miles hace pensar en un índice que no es lo que crees.',
    },
    {
      id: 'region',
      padre: 'bloque',
      nombre: 'Los límites del bloque',
      categoria: 'observacion',
      queEs: 'La dirección del primer byte y la del siguiente al último.',
      porQue:
        'El corchete quiere decir que ese extremo entra, y el paréntesis, que no. `0x58` menos `0x40` son 24.',
    },
    {
      id: 'pedido',
      padre: 'bloque',
      nombre: 'Dónde se pidió',
      categoria: 'implementacion',
      queEs: 'Las llamadas por las que se llegó a `malloc`. La que importa es la línea 6 de `apodo.c`.',
      porQue: 'ASan las guardó en la zona roja del bloque al entregarlo.',
      sinElla: 'Sabrías que el bloque es pequeño y no quién decidió el tamaño.',
    },
    {
      id: 'mapa',
      padre: null,
      nombre: 'El mapa de la sombra',
      categoria: 'implementacion',
      queEs:
        'Un trozo de la memoria sombra, con la dirección del programa a la izquierda. Cada pareja de cifras son ocho bytes y cada fila, 128.',
      porQue: 'Enseña lo que hay alrededor. Sirve cuando el resto del informe no basta.',
      detalle: ['El informe trae más filas y una lista con lo que quiere decir cada valor.'],
    },
    {
      id: 'los-24',
      padre: 'mapa',
      nombre: 'Los 24 bytes del apodo',
      categoria: 'implementacion',
      queEs: 'Tres grupos de ocho en los que se puede tocar todo.',
      porQue: 'Tres por ocho son los 24 que se pidieron.',
      detalle: ['Los otros tres `00` de la fila son otro bloque de 24 bytes que ya estaba pedido.'],
    },
    {
      id: 'marcado',
      padre: 'mapa',
      nombre: 'El byte de la dirección del error',
      categoria: 'implementacion',
      queEs: 'El primer grupo de la zona roja de detrás.',
      porQue: 'Al ver `fa`, la comprobación avisó.',
      sinElla: 'El 25.º byte habría caído en memoria sin dueño y el programa habría seguido.',
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'distancia',
      hacia: 'escribir',
      explicacion: 'Dice por cuánto se ha salido. 26 no caben en 24.',
    },
    {
      tipo: 'describe',
      desde: 'direccion',
      hacia: 'marcado',
      explicacion: 'Es la sombra de esta dirección.',
    },
    {
      tipo: 'necesita',
      desde: 'clase',
      hacia: 'marcado',
      explicacion: 'ASan eligió el nombre al ver este valor.',
    },
    {
      tipo: 'necesita',
      desde: 'en-main',
      hacia: 'pedido',
      explicacion: 'La línea 7 copia en lo que pidió la 6.',
    },
    { tipo: 'precede', desde: 'en-main', hacia: 'en-strcpy', explicacion: 'Es quien la llama.' },
    {
      tipo: 'describe',
      desde: 'registros',
      hacia: 'en-strcpy',
      explicacion: 'Dicen en qué instrucción de esa función estaba el programa.',
    },
    {
      tipo: 'describe',
      desde: 'region',
      hacia: 'los-24',
      explicacion: 'Son los mismos 24 bytes, dichos con sus direcciones.',
    },
  ],
  recorridos: [
    {
      id: 'para-arreglarlo',
      titulo: 'En qué orden se lee',
      pasos: [
        { pieza: 'clase', texto: 'Primero, qué clase de error es. Alguien se ha salido de un bloque.' },
        { pieza: 'en-main', texto: 'Después, la línea de tu código. Es la 7 de `apodo.c`.' },
        { pieza: 'escribir', texto: 'Quería escribir 26 bytes.' },
        { pieza: 'distancia', texto: 'El bloque era de 24, y el acceso se ha pasado por poco.' },
        {
          pieza: 'pedido',
          texto:
            'Se pidió en la línea 6. Ahí está el tamaño que hay que corregir, o la copia que hay que limitar.',
        },
      ],
    },
  ],
  fuentes: [
    { recurso: '04-paper-2012-serebryany-asan-2012', lugar: '§3.3, pág. 4' },
    { recurso: '04-especificacion-2025-clang-asan', lugar: '«Symbolizing the Reports»' },
  ],
};

export default diseccion;
