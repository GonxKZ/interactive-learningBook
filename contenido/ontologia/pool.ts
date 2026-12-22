import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'pool',
  nombre: 'pool',
  ingles: 'pool allocator',
  variantes: ['memory pool', 'object pool'],
  necesidad:
    'Las balas de un juego nacen y desaparecen en cualquier orden, a centenares por segundo. Lo único que tienen en común es que miden todas lo mismo, y a `malloc` no hay manera de decírselo.',
  definicion:
    'Asignador que reparte casillas del mismo tamaño. Las libres forman una lista enlazada que se guarda dentro de ellas, y pedir y liberar consisten en quitar o poner la primera.',
  frontera:
    'Solo sirve para objetos que quepan en la casilla, y lo que sobra en cada una se pierde. No recuerda qué casillas están libres más que por la lista, así que liberar la misma dos veces hace que se la lleven dos dueños. Y como la lista está escrita en las propias casillas, quien escriba en una ya liberada la rompe, y el programa cae más tarde, en una petición que no tiene la culpa.',
  falsosAmigos: [
    {
      palabra: 'thread pool',
      idioma: 'en',
      aclaracion:
        'Un grupo de hilos ya creados que esperan trabajo. Comparte la idea de no crear y destruir cada vez, pero no reparte memoria.',
    },
    {
      palabra: 'object pool',
      idioma: 'en',
      aclaracion:
        'En los libros de patrones suele ser un almacén de objetos ya construidos que se prestan y se recogen. Está más cerca de un slab que de un pool de memoria, donde cada casilla libre son solo bytes.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se escribe a mano, con una unión del tipo que se guarda y de un puntero a la casilla libre siguiente.',
      codigo: 'union casilla {\n    union casilla *siguiente;\n    struct bala bala;\n};',
    },
    cpp: {
      como: '`std::pmr::unsynchronized_pool_resource` lleva varios pools, uno por tamaño, y manda cada petición al más pequeño que le sirva. `synchronized_pool_resource` es lo mismo para varios hilos.',
    },
    java: {
      como: 'El recolector se encarga de la memoria, así que un pool de objetos casi solo compensa con los que cuesta mucho crear, como las conexiones a una base de datos.',
    },
    python: {
      como: 'CPython los usa por dentro. Su asignador, pymalloc, sirve los objetos de hasta 512 bytes desde listas separadas por tamaños.',
    },
    rust: {
      como: 'No hay ninguno en la biblioteca estándar. Para el mismo problema es corriente guardar los objetos en un `Vec` y usar índices, con una lista de los índices que han quedado libres.',
    },
    cuda: {
      como: 'Los *memory pools* de `cudaMallocAsync` guardan la memoria liberada para no pedírsela otra vez al controlador. A diferencia de los de aquí, dan bloques de tamaños distintos.',
    },
  },
  vecinos: [
    {
      termino: 'asignador',
      vinculo: 'es-un',
      explicacion: 'Es un asignador que solo sabe dar un tamaño.',
    },
    {
      termino: 'slab',
      vinculo: 'se-distingue-de',
      explicacion:
        'El slab añade una cuenta por página, con la que puede entregar las que se quedan vacías, y puede guardar los objetos ya construidos.',
    },
  ],
  citas: [
    { recurso: '04-guia_curso-2019-gingerbill-4', lugar: '«Free Lists»' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§20.4.5.1' },
    { recurso: '09-2026-python-capi-memory', lugar: '«The pymalloc allocator»' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§4.3.3' },
  ],
});
