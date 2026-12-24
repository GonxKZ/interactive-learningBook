import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const guia = (lugar: string) => ({ recurso: 'linux-2026-dma-api-howto', lugar });
const ldd3 = (lugar: string) => ({ recurso: 'corbet-rubini-kroah-hartman-2005-ldd3', lugar });

const diseccion: Diseccion = {
  id: 'dis-pedir-una-direccion-de-bus',
  titulo: 'Conceder un búfer a un dispositivo',
  pregunta:
    '¿Qué hay que decirle al núcleo para que un dispositivo pueda escribir en tu búfer, y qué te devuelve?',
  gramatica: 'c',
  texto: 'destino = dma_map_single(dev, bufer, 1500, DMA_FROM_DEVICE);',
  seLee:
    'Concédele a este dispositivo los 1500 bytes que empiezan en `bufer`, que es él quien va a escribir, y dame la dirección con la que tiene que nombrarlos.',
  tramos: {
    llamada: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 61 }],
    'llamada/destino': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 8 }],
    'llamada/funcion': [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 25 }],
    'llamada/dev': [{ linea: 1, columna: 26, lineaFinal: 1, columnaFinal: 29 }],
    'llamada/bufer': [{ linea: 1, columna: 31, lineaFinal: 1, columnaFinal: 36 }],
    'llamada/tamano': [{ linea: 1, columna: 38, lineaFinal: 1, columnaFinal: 42 }],
    'llamada/sentido': [{ linea: 1, columna: 44, lineaFinal: 1, columnaFinal: 59 }],
  },
  piezas: [
    {
      id: 'llamada',
      padre: null,
      nombre: 'La concesión entera',
      ingles: 'streaming DMA mapping',
      categoria: 'implementacion',
      queEs:
        'Prepara un búfer para una sola transferencia. En la guía de Linux se llama correspondencia de flujo.',
      porQue:
        'El dispositivo no entiende las direcciones del programa, y el búfer puede tener bytes que solo están en una caché. Aquí se arreglan las dos cosas.',
      detalle: [
        'Cuando el dispositivo acaba hay que deshacerla con `dma_unmap_single`. Las direcciones de bus son un recurso que comparten todos los controladores, y si nadie las devuelve se acaban.',
      ],
      cita: guia('«Using Streaming DMA mappings»'),
    },
    {
      id: 'llamada/destino',
      padre: 'llamada',
      nombre: '`destino`, lo que se le da al dispositivo',
      ingles: 'dma_addr_t',
      categoria: 'implementacion',
      termino: 'direccion-de-bus',
      queEs: 'Una dirección de bus, de tipo `dma_addr_t`. Es lo que se escribe en la ficha.',
      porQue: 'Es el único número que el dispositivo puede usar para llegar al búfer.',
      sinElla: 'La ficha apuntaría a otro sitio.',
      detalle: [
        'No es un puntero. El procesador no puede leer a través de ella, y por eso su tipo es un entero que no se puede desreferenciar.',
        'Puede venir mal. Si no quedan direcciones, la llamada falla, y hay que comprobarlo con `dma_mapping_error` antes de usarla. Darle a la tarjeta un error como si fuera una dirección corrompe la memoria de otro.',
      ],
      cita: guia('«CPU and DMA addresses» y «Using Streaming DMA mappings»'),
    },
    {
      id: 'llamada/funcion',
      padre: 'llamada',
      nombre: '`dma_map_single`, conceder un trozo seguido',
      ingles: 'map a single region',
      categoria: 'implementacion',
      queEs: 'Una función del núcleo de Linux. Solo la usan los controladores.',
      porQue:
        'Cada máquina lo resuelve a su manera, con un IOMMU, con una copia intermedia o sin hacer nada. El controlador escribe una vez la misma llamada.',
      sinElla: 'Cada controlador tendría que saber cómo es por dentro cada ordenador.',
      detalle: [
        'Si el dispositivo no alcanza el búfer, por ejemplo porque solo sabe escribir direcciones de 32 bits y no hay IOMMU, el núcleo usa otro que sí alcanza y copia los datos de uno a otro.',
      ],
      cita: ldd3('cap. 15, pp. 445 y 448-449'),
    },
    {
      id: 'llamada/dev',
      padre: 'llamada',
      nombre: '`dev`, a quién se le concede',
      ingles: 'device',
      categoria: 'implementacion',
      queEs: 'El dispositivo que hará la transferencia.',
      porQue: 'La misma dirección de bus puede llevar a sitios distintos según qué tarjeta la escriba.',
      sinElla: 'El permiso valdría para cualquiera, o para nadie.',
      cita: guia('«Using Streaming DMA mappings»'),
    },
    {
      id: 'llamada/bufer',
      padre: 'llamada',
      nombre: '`bufer`, la dirección que ve el programa',
      ingles: 'CPU virtual address',
      categoria: 'implementacion',
      queEs: 'Un puntero normal, dentro del núcleo del sistema.',
      porQue: 'Es el nombre que el controlador ya tiene para esos bytes.',
      sinElla: 'No se sabría qué páginas hay que conceder.',
      detalle: [
        'Los bytes de alrededor también cuentan. Si comparten línea de caché con otra variable, en una máquina sin coherencia con los dispositivos se puede perder lo que se escriba en ella mientras dura la transferencia.',
      ],
      cita: guia('«Types of DMA mappings»'),
    },
    {
      id: 'llamada/tamano',
      padre: 'llamada',
      nombre: '`1500`, cuántos bytes',
      ingles: 'size',
      categoria: 'implementacion',
      queEs: 'El tamaño de lo que se concede. Aquí, lo que cabe en un paquete corriente de una red Ethernet.',
      porQue: 'Fuera de ese trozo, el dispositivo no debe tocar nada.',
      sinElla: 'No habría límite que vigilar.',
      detalle: [
        'El IOMMU protege por páginas. Si concedes 1500 bytes de una de 4096, puede que la tarjeta alcance también los otros 2596.',
      ],
      cita: guia('«Using Streaming DMA mappings»'),
    },
    {
      id: 'llamada/sentido',
      padre: 'llamada',
      nombre: '`DMA_FROM_DEVICE`, quién escribe',
      ingles: 'DMA direction',
      categoria: 'implementacion',
      queEs: 'Los datos van del dispositivo a la memoria. Es lo que toca al recibir un paquete.',
      porQue:
        'Según el sentido hay que hacer cosas opuestas con las cachés. Si va a leer el dispositivo, hay que escribir en la memoria lo que esté pendiente. Si va a escribir él, hay que tirar las copias viejas.',
      sinElla: 'Habría que hacer las dos cosas cada vez, por si acaso.',
      detalle: [
        'Los otros dos sentidos son `DMA_TO_DEVICE`, de la memoria al dispositivo, y `DMA_BIDIRECTIONAL`, que vale para los dos y cuesta más.',
      ],
      cita: ldd3('cap. 15, p. 449'),
    },
  ],
  relaciones: [
    {
      tipo: 'transforma',
      desde: 'llamada/bufer',
      hacia: 'llamada/destino',
      explicacion:
        'Entra una dirección que solo entiende el procesador y sale una que solo entiende el dispositivo.',
    },
    {
      tipo: 'necesita',
      desde: 'llamada/funcion',
      hacia: 'llamada/dev',
      explicacion: 'Con él elige qué tabla tocar y sabe hasta qué dirección llega el dispositivo.',
    },
    {
      tipo: 'necesita',
      desde: 'llamada/funcion',
      hacia: 'llamada/bufer',
      explicacion: 'De ahí saca las páginas físicas que hay detrás.',
    },
    {
      tipo: 'describe',
      desde: 'llamada/tamano',
      hacia: 'llamada/bufer',
      explicacion: 'Dice dónde termina.',
    },
    {
      tipo: 'controla',
      desde: 'llamada/sentido',
      hacia: 'llamada/funcion',
      explicacion: 'Decide si hay que vaciar las cachés hacia la memoria o descartar lo que tengan.',
    },
    {
      tipo: 'alimenta',
      desde: 'llamada/funcion',
      hacia: 'llamada/destino',
      explicacion: 'Devuelve la dirección, o un error que hay que mirar.',
    },
    {
      tipo: 'posee',
      desde: 'llamada/dev',
      hacia: 'llamada/bufer',
      explicacion: 'Desde que la llamada vuelve hasta que se deshace, el búfer es suyo.',
      cita: ldd3('cap. 15, p. 449'),
    },
  ],
  recorridos: [
    {
      id: 'leerla',
      titulo: 'Leer la llamada en orden',
      pasos: [
        { pieza: 'llamada/dev', texto: 'Va a trabajar esta tarjeta.' },
        { pieza: 'llamada/bufer', texto: 'Con estos bytes, que yo conozco por este puntero.' },
        { pieza: 'llamada/tamano', texto: 'Son 1500.' },
        { pieza: 'llamada/sentido', texto: 'Los va a escribir ella, así que lo que haya ahora no importa.' },
        { pieza: 'llamada/destino', texto: 'Y este es el nombre que tiene que usar para encontrarlos.' },
      ],
    },
  ],
  fuentes: [
    guia('«CPU and DMA addresses» y «Using Streaming DMA mappings»'),
    ldd3('cap. 15, pp. 445 y 448-449'),
  ],
};

export default diseccion;
