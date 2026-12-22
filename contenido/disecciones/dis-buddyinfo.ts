import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const PROC = '03-especificacion-2025-linux-proc';
const FISICA = '03-especificacion-2025-kdoc-mm_physical_memory';

const texto = `Node 0, zone   Normal  10400  10447    179    472    567    855    319     68     14     24      3
`;

const diseccion: Diseccion = {
  id: 'dis-buddyinfo',
  titulo: 'Una línea de `/proc/buddyinfo`',
  pregunta: '¿Cuántos huecos hay de cada tamaño, y cuánta memoria suman?',
  gramatica: 'txt',
  texto,
  seLee:
    'En la zona Normal del nodo cero hay 10 400 huecos de una página, 10 447 de dos, 179 de cuatro, y así doblando hasta 3 huecos de 1024 páginas.',
  tramos: {
    donde: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 22 }],
    'donde/nodo': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 7 }],
    'donde/zona': [{ linea: 1, columna: 16, lineaFinal: 1, columnaFinal: 22 }],
    huecos: [{ linea: 1, columna: 24, lineaFinal: 1, columnaFinal: 99 }],
    'huecos/orden-0': [{ linea: 1, columna: 24, lineaFinal: 1, columnaFinal: 29 }],
    'huecos/orden-1': [{ linea: 1, columna: 31, lineaFinal: 1, columnaFinal: 36 }],
    'huecos/intermedios': [{ linea: 1, columna: 40, lineaFinal: 1, columnaFinal: 85 }],
    'huecos/orden-9': [{ linea: 1, columna: 90, lineaFinal: 1, columnaFinal: 92 }],
    'huecos/orden-10': [{ linea: 1, columna: 98, lineaFinal: 1, columnaFinal: 99 }],
  },
  piezas: [
    {
      id: 'donde',
      padre: null,
      nombre: 'De qué memoria se habla',
      categoria: 'implementacion',
      queEs: 'El nodo y la zona a los que pertenecen los huecos de esta línea.',
      porQue: 'Hay un sistema buddy por cada zona de cada nodo, y nunca se juntan bloques de dos zonas.',
      sinElla: 'No se sabría si los huecos sirven para quien los necesita.',
    },
    {
      id: 'donde/nodo',
      padre: 'donde',
      nombre: '`Node 0`',
      categoria: 'implementacion',
      queEs: 'El banco de memoria. Un portátil tiene uno solo.',
      porQue:
        'En las máquinas con varios procesadores, cada uno tiene memoria más cerca y memoria más lejos, y Linux las reparte por separado.',
      cita: { recurso: FISICA, lugar: '«Introduction»' },
    },
    {
      id: 'donde/zona',
      padre: 'donde',
      nombre: '`Normal`',
      categoria: 'implementacion',
      queEs:
        'La zona de los marcos sin restricciones, que el núcleo del sistema operativo puede usar en cualquier momento.',
      porQue:
        'Las otras, `DMA` y `DMA32`, son las direcciones bajas. Se apartan por si algún dispositivo no sabe llegar más arriba.',
      cita: { recurso: FISICA, lugar: '«Introduction»' },
    },
    {
      id: 'huecos',
      padre: null,
      nombre: 'Los huecos, de menor a mayor',
      categoria: 'observacion',
      queEs:
        'Cuántos bloques libres hay de cada orden. La primera columna es el orden 0, y en cada paso a la derecha el bloque mide el doble.',
      porQue:
        'Saber cuánta memoria libre hay no basta. Quien necesita 2 MiB seguidos necesita saber si están juntos.',
      detalle: [
        'Los números cuentan bloques y no páginas. Para saber cuánta memoria hay en una columna se multiplica por su tamaño.',
        'Un bloque se cuenta una sola vez, en el orden más alto que ha conseguido. Los 3 de la última columna no aparecen en las anteriores aunque dentro de cada uno haya 1024 páginas.',
      ],
      cita: { recurso: PROC, lugar: '§1.2, «Kernel data»' },
    },
    {
      id: 'huecos/orden-0',
      padre: 'huecos',
      nombre: 'Orden 0',
      categoria: 'observacion',
      queEs: '10 400 páginas sueltas de 4 KiB, casi 41 MiB.',
      porQue:
        'Son páginas cuya pareja no está en estas listas. Si estuviera, las dos se habrían juntado y contarían en la columna siguiente. Puede estar ocupada, o libre y apartada para un procesador.',
    },
    {
      id: 'huecos/orden-1',
      padre: 'huecos',
      nombre: 'Orden 1',
      categoria: 'observacion',
      queEs: '10 447 bloques de dos páginas, casi 82 MiB.',
      porQue:
        'Entre esta columna y la anterior están nueve de cada diez huecos de la zona, y solo la cuarta parte de su memoria libre.',
    },
    {
      id: 'huecos/intermedios',
      padre: 'huecos',
      nombre: 'Órdenes 2 a 8',
      categoria: 'observacion',
      queEs: 'Bloques de 16 KiB a 1 MiB.',
      porQue: 'De aquí salen, partiéndolos, las páginas sueltas cuando se acaban las dos primeras columnas.',
      familia: { cuantas: 7, seDistinguenPor: 'el tamaño, que se dobla en cada orden' },
    },
    {
      id: 'huecos/orden-9',
      padre: 'huecos',
      nombre: 'Orden 9',
      categoria: 'observacion',
      queEs: '24 bloques de 512 páginas, que son 2 MiB cada uno.',
      porQue:
        'Es justo el tamaño de una página enorme en x86-64. Sin bloques de este orden o del siguiente, no se puede dar ninguna sin mover antes otras páginas.',
      detalle: [
        'Entre esta columna y la última hay sitio para 30 páginas enormes. Los 469 MiB que la zona tiene libres darían para 234 si estuvieran juntos.',
      ],
    },
    {
      id: 'huecos/orden-10',
      padre: 'huecos',
      nombre: 'Orden 10',
      categoria: 'observacion',
      queEs: '3 bloques de 1024 páginas, de 4 MiB cada uno.',
      porQue:
        'Es el orden más alto que maneja el sistema buddy de este núcleo de Linux. Dos bloques de 4 MiB que sean vecinos se quedan como dos.',
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'huecos',
      hacia: 'donde',
      explicacion: 'Los once números hablan solo de esta zona de este nodo.',
    },
    {
      tipo: 'posee',
      desde: 'donde/nodo',
      hacia: 'donde/zona',
      explicacion: 'Cada nodo tiene sus propias zonas.',
    },
    {
      tipo: 'transforma',
      desde: 'huecos/orden-0',
      hacia: 'huecos/orden-1',
      explicacion:
        'Cuando se libera la pareja de una de estas páginas, desaparece un hueco de aquí y aparece uno allí.',
    },
    {
      tipo: 'transforma',
      desde: 'huecos/orden-1',
      hacia: 'huecos/intermedios',
      explicacion: 'Dos bloques de dos páginas que sean pareja forman uno de cuatro.',
    },
    {
      tipo: 'alimenta',
      desde: 'huecos/intermedios',
      hacia: 'huecos/orden-0',
      explicacion: 'Si faltan páginas sueltas, se parte un bloque mayor y sus mitades van bajando de orden.',
    },
    {
      tipo: 'transforma',
      desde: 'huecos/orden-9',
      hacia: 'huecos/orden-10',
      explicacion: 'Dos bloques de 2 MiB que sean pareja suben a la última columna.',
    },
  ],
  recorridos: [
    {
      id: 'sumar',
      titulo: 'De los huecos a los mebibytes',
      pasos: [
        {
          pieza: 'huecos/orden-0',
          texto: '10 400 huecos de una página. Con páginas de 4 KiB son casi 41 MiB.',
        },
        { pieza: 'huecos/orden-1', texto: '10 447 huecos de dos páginas. A 8 KiB cada uno, casi 82 MiB.' },
        {
          pieza: 'huecos/intermedios',
          texto: 'Las siete columnas siguientes suman 287 MiB. Pocos huecos, pero cada vez más grandes.',
        },
        { pieza: 'huecos/orden-9', texto: '24 bloques de 2 MiB son 48 MiB.' },
        {
          pieza: 'huecos/orden-10',
          texto:
            '3 de 4 MiB, otros 12. En total 469 MiB libres, y solo 60 en bloques donde cabe una página enorme.',
        },
      ],
    },
  ],
  fuentes: [
    { recurso: PROC, lugar: '§1.2, «Kernel data»' },
    { recurso: FISICA, lugar: '«Zones»' },
  ],
};

export default diseccion;
