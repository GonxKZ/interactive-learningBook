import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const TCMALLOC = '04-especificacion-2024-tcmalloc-design';
const DELANTE: Cita = { recurso: TCMALLOC, lugar: '«The TCMalloc Front-end» y «Per-CPU Mode»' };
const TRASLADO: Cita = { recurso: TCMALLOC, lugar: '«Transfer Cache»' };
const CENTRAL: Cita = { recurso: TCMALLOC, lugar: '«Central Free List»' };
const MAPA: Cita = { recurso: TCMALLOC, lugar: '«Pagemap and Spans»' };
const DETRAS: Cita = { recurso: TCMALLOC, lugar: '«TCMalloc Backend» y «Legacy Pageheap»' };

const piezas: readonly Pieza[] = [
  {
    id: 'hilos',
    padre: null,
    nombre: 'Los hilos del programa',
    categoria: 'ilustracion',
    queEs: 'Quienes llaman a `malloc` y a `free`. Aquí hay cuatro trabajando, uno en cada CPU.',
    porQue: 'Todo lo demás existe para que no tengan que esperarse unos a otros.',
    familia: { cuantas: 4, seDistinguenPor: 'la CPU en la que están ahora' },
    capitulo: 'hilos',
  },
  {
    id: 'delante',
    padre: null,
    nombre: 'La caché de delante',
    ingles: 'front-end',
    categoria: 'implementacion',
    queEs:
      'Unas listas de bloques libres que solo puede tocar un hilo a la vez. Hay una caché para cada CPU.',
    porQue:
      'Casi todas las peticiones se contestan aquí sin ningún cerrojo. Si fuera una por hilo, con miles de hilos gastaría demasiada memoria.',
    sinElla: 'Cada petición tendría que cerrar un cerrojo que quieren todos los demás hilos.',
    familia: { cuantas: 4, seDistinguenPor: 'la CPU a la que sirven' },
    termino: 'cache-por-hilo',
    cita: DELANTE,
  },
  {
    id: 'delante/lista',
    padre: 'delante',
    nombre: 'La lista de un tamaño',
    categoria: 'implementacion',
    queEs:
      'Un array con las direcciones de los bloques libres de un solo tamaño, y la cuenta de cuántos hay.',
    porQue:
      'Pedir es leer la última dirección y restar uno a la cuenta. Esa resta es la única escritura, y por eso cabe en una secuencia reiniciable.',
    detalle: [
      'La lista tiene un máximo que cambia. Crece si se queda vacía a menudo y les quita sitio a las de otros tamaños de la misma CPU.',
    ],
    cita: DELANTE,
  },
  {
    id: 'traslado',
    padre: null,
    nombre: 'La caché de traslado',
    ingles: 'transfer cache',
    categoria: 'implementacion',
    queEs: 'Otro array de bloques libres, uno por tamaño, que comparten todas las CPU.',
    porQue:
      'Si una CPU solo pide y otra solo libera, los bloques pasan por aquí de la segunda a la primera, en lotes y sin mirar de qué página son.',
    sinElla: 'Cada lote tendría que repartirse por sus páginas y volver a sacarse de ellas.',
    familia: { cuantas: 3, seDistinguenPor: 'el tamaño de sus bloques' },
    cita: TRASLADO,
  },
  {
    id: 'cerrojo',
    padre: null,
    nombre: 'El cerrojo de cada tamaño',
    ingles: 'mutex',
    categoria: 'implementacion',
    queEs: 'Lo que cierra quien quiera tocar las listas de en medio.',
    porQue:
      'Estas listas son de todos. Se nota poco porque se viene aquí una vez por lote, y porque quien busca otro tamaño usa otro cerrojo.',
    sinElla: 'Dos CPU podrían llevarse el mismo lote, y dos hilos escribirían en el mismo bloque.',
    familia: { cuantas: 3, seDistinguenPor: 'el tamaño que cierran' },
    capitulo: 'hilos',
    cita: { recurso: TCMALLOC, lugar: '«TCMalloc Middle-end»' },
  },
  {
    id: 'central',
    padre: null,
    nombre: 'La lista central',
    ingles: 'central free list',
    categoria: 'implementacion',
    queEs: 'Los grupos de páginas que sirven un tamaño, con los bloques que tienen libres.',
    porQue:
      'Es la que sabe de qué grupo es cada bloque. Cuando a un grupo le vuelven todos, puede devolver las páginas enteras.',
    familia: { cuantas: 3, seDistinguenPor: 'el tamaño de sus bloques' },
    cita: CENTRAL,
  },
  {
    id: 'central/grupo',
    padre: 'central',
    nombre: 'Un grupo de páginas',
    ingles: 'span',
    categoria: 'implementacion',
    queEs: 'Unas cuantas páginas seguidas, partidas en bloques iguales. Aquí hay 32.',
    porQue:
      'Con todos los bloques iguales no hacen falta cabeceras, y basta con apuntar el tamaño una vez para todos.',
    cifras: [{ nombre: 'Bloques en el dibujo', valor: '32', categoria: 'ilustracion' }],
    cita: MAPA,
  },
  {
    id: 'mapa',
    padre: null,
    nombre: 'El mapa de páginas',
    ingles: 'pagemap',
    categoria: 'implementacion',
    queEs: 'Una tabla que, con el número de página de una dirección, dice a qué grupo pertenece.',
    porQue:
      'A `free` solo le llega una dirección. Como los bloques no llevan cabecera, el tamaño hay que buscarlo en otro sitio.',
    sinElla: '`free` no sabría en qué lista poner el bloque.',
    detalle: [
      'Pertenece al asignador, y no tiene nada que ver con la tabla de páginas del procesador. Sus páginas miden 4, 8, 32 o 256 KiB según cómo se compile.',
      'Si el compilador sabe el tamaño del objeto, se lo dice al liberar y no hace falta mirar.',
    ],
    cita: MAPA,
  },
  {
    id: 'detras',
    padre: null,
    nombre: 'El montón de páginas',
    ingles: 'back-end, page heap',
    categoria: 'implementacion',
    queEs: 'Las páginas que ahora no sirven a ningún tamaño, ordenadas por cuántas hay seguidas.',
    porQue:
      'Aquí una página deja de ser de un tamaño y puede empezar a ser de otro. También es quien pide memoria al sistema y se la devuelve.',
    sinElla:
      'Habría que ir al sistema por cada grupo, y las páginas vacías de un tamaño no servirían a los demás.',
    familia: { cuantas: 3, seDistinguenPor: 'cuántas páginas seguidas tienen' },
    cita: DETRAS,
  },
  {
    id: 'sistema',
    padre: null,
    nombre: 'El sistema operativo',
    categoria: 'implementacion',
    queEs: 'Quien tiene la memoria del ordenador. Da direcciones con `mmap`, en trozos grandes.',
    porQue:
      'Una llamada al sistema tarda mucho más que quitar un bloque de una lista. Se viene lo menos posible.',
    termino: 'sistema-operativo',
    cita: DETRAS,
  },
];

const lamina: Lamina = {
  id: 'lam-tres-capas-de-un-asignador-moderno',
  titulo: 'Las tres partes de un asignador para muchos núcleos',
  pregunta: '¿Cuántas de estas piezas toca un `malloc`?',
  piezas,
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'hilos',
      hacia: 'delante',
      explicacion: 'Piden y liberan aquí. En el caso corriente no pasan a la siguiente parte.',
    },
    {
      tipo: 'alimenta',
      desde: 'traslado',
      hacia: 'delante/lista',
      explicacion: 'Un lote de bloques cuando la lista se vacía. El mismo camino al revés cuando se llena.',
    },
    {
      tipo: 'alimenta',
      desde: 'central',
      hacia: 'traslado',
      explicacion: 'Los bloques que faltan cuando en la caché de traslado no quedan bastantes.',
    },
    {
      tipo: 'protege',
      desde: 'cerrojo',
      hacia: 'traslado',
      explicacion: 'Solo entra una CPU a la vez, y sale con un lote entero.',
    },
    {
      tipo: 'protege',
      desde: 'cerrojo',
      hacia: 'central',
      explicacion: 'Mientras alguien saca bloques de los grupos, los demás esperan.',
    },
    {
      tipo: 'alimenta',
      desde: 'detras',
      hacia: 'central',
      explicacion: 'Páginas seguidas, que aquí se parten en bloques.',
    },
    {
      tipo: 'alimenta',
      desde: 'sistema',
      hacia: 'detras',
      explicacion: 'Un trozo grande de direcciones con cada `mmap`.',
    },
    {
      tipo: 'describe',
      desde: 'mapa',
      hacia: 'central/grupo',
      explicacion: 'Dice de qué grupo es una dirección, y con él, cuánto mide el bloque.',
    },
    {
      tipo: 'necesita',
      desde: 'central',
      hacia: 'mapa',
      explicacion: 'Cuando le devuelven un bloque, con el mapa sabe en qué grupo ponerlo.',
    },
    {
      tipo: 'compite',
      desde: 'hilos',
      hacia: 'cerrojo',
      explicacion: 'Los de distintas CPU se encuentran aquí, y solo si buscan el mismo tamaño.',
    },
  ],
  recorridos: [
    {
      id: 'sin-salir-de-delante',
      titulo: 'Un `malloc` corriente',
      pasos: [
        { pieza: 'hilos', texto: 'Un hilo pide 60 bytes, que se redondean a la clase de 64.' },
        { pieza: 'delante', texto: 'Mira en qué CPU está y va a su caché. No cierra nada.' },
        { pieza: 'delante/lista', texto: 'Se lleva el último bloque de la lista de 64, y ha terminado.' },
      ],
    },
    {
      id: 'hasta-el-sistema',
      titulo: 'Un `malloc` con mala suerte',
      pasos: [
        { pieza: 'delante/lista', texto: 'La lista de 64 está vacía.' },
        { pieza: 'cerrojo', texto: 'Se cierra el cerrojo de ese tamaño.' },
        { pieza: 'traslado', texto: 'Tampoco hay ningún lote esperando.' },
        { pieza: 'central', texto: 'Ninguno de los grupos de 64 tiene un bloque libre.' },
        { pieza: 'detras', texto: 'No queda ninguna fila de páginas bastante larga.' },
        {
          pieza: 'sistema',
          texto: 'Se pide un trozo grande con `mmap`. De él salen un grupo, un lote y el bloque.',
        },
        {
          pieza: 'delante/lista',
          texto: 'El hilo tiene su bloque, y en la lista quedan los demás del lote para las próximas veces.',
        },
      ],
    },
    {
      id: 'desde-otro-hilo',
      titulo: 'Un bloque que pide una CPU y libera otra',
      pasos: [
        { pieza: 'mapa', texto: '`free` recibe una dirección y busca aquí de qué tamaño es.' },
        { pieza: 'delante/lista', texto: 'El bloque se queda en la lista de la CPU que libera.' },
        {
          pieza: 'traslado',
          texto: 'Cuando esa lista se llena, un lote entero baja a la caché de traslado.',
        },
        {
          pieza: 'delante',
          texto: 'La CPU que no para de pedir se queda sin bloques y se lleva ese mismo lote.',
        },
      ],
    },
  ],
  omite: [
    'Son las partes de TCMalloc. glibc, jemalloc y mimalloc las reparten de otra manera, aunque los cuatro tienen algo delante que se toca sin cerrojo y algo detrás que trata con el sistema.',
    'Hay tres tamaños, cuatro CPU y lotes de ocho bloques para que se vea. TCMalloc tiene entre 60 y 80 tamaños.',
    'El montón de páginas del dibujo es el antiguo, una lista por cada número de páginas seguidas. El actual trabaja en trozos del tamaño de una página enorme para fallar menos en la TLB.',
  ],
  fuentes: [DELANTE, TRASLADO, CENTRAL, MAPA, DETRAS],
};

export default lamina;
