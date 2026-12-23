import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cache-por-hilo',
  nombre: 'caché por hilo',
  ingles: 'thread cache',
  variantes: ['thread-local cache', 'tcache'],
  necesidad:
    'Dieciséis hilos piden memoria a la vez y el asignador tiene un cerrojo. Aunque cada petición tarde muy poco, se hacen de una en una, y el cerrojo va de un núcleo a otro con cada turno.',
  definicion:
    'Unas pocas listas de bloques libres, una por tamaño, que pertenecen a un solo hilo. El hilo pide y libera ahí sin ningún cerrojo, y solo va a las listas comunes cuando la suya se vacía o se llena, con varios bloques en cada viaje.',
  frontera:
    'Lo que guarda la caché de un hilo no lo puede usar otro. Por eso tiene un tope, y por eso con miles de hilos la suma de todas puede ocupar más que los datos del programa. No guarda copias de nada, como sí hace la caché del procesador. Guarda bloques que están libres.',
  falsosAmigos: [
    {
      palabra: 'caché',
      idioma: 'es',
      aclaracion:
        'La caché del procesador guarda copias de datos que están en la memoria. Esta guarda bloques que nadie está usando, y si se vacía no se pierde nada.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La pone el asignador, y el programa no la ve. La de glibc se llama *tcache*. Para escribir una propia se usa `thread_local`.',
      codigo: 'static thread_local struct bloque *mios;',
    },
    cpp: {
      como: 'Los `new` de las bibliotecas de GCC y de Clang llaman a `malloc`, así que usan la suya.',
    },
    java: {
      como: 'HotSpot da a cada hilo un trozo del montón, su *TLAB*, y el hilo crea objetos en él avanzando un puntero. No hay listas de huecos porque de liberar se ocupa el recolector.',
    },
    python: {
      como: 'Desde la versión 3.13, la variante de CPython sin cerrojo global usa mimalloc, que da a cada hilo sus propias páginas.',
    },
    rust: {
      como: 'Si no se cambia el asignador, en Linux se pide a `malloc` y sirve la caché que tenga el de la biblioteca de C.',
    },
    cuda: {
      noExiste:
        'Un programa en la GPU tiene miles de hilos a la vez, y una lista para cada uno gastaría demasiada memoria. Se reserva antes de empezar.',
    },
  },
  vecinos: [
    {
      termino: 'asignador',
      vinculo: 'parte-de',
      explicacion: 'Es la parte de delante, la que contesta a casi todas las peticiones.',
    },
    {
      termino: 'comparticion-falsa',
      vinculo: 'se-distingue-de',
      explicacion:
        'Como cada hilo reparte sus bloques, dos hilos no suelen recibir trozos de la misma línea. Si un bloque cambia de hilo al liberarse, puede volver a pasar.',
    },
  ],
  citas: [
    {
      recurso: '04-especificacion-2007-tcmalloc-original-2007',
      lugar: '«Small Object Allocation» y «Sizing Thread Cache Free Lists»',
    },
    { recurso: '04-especificacion-2024-tcmalloc-design', lugar: '«The TCMalloc Front-end»' },
    { recurso: '09-2019-shipilev-quark-04-tlab-allocation', lugar: '«Question» y «Experiment»' },
    { recurso: '09-2026-python-capi-memory', lugar: '«The mimalloc allocator»' },
  ],
});
