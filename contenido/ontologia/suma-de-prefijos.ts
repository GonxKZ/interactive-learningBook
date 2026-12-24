import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'suma-de-prefijos',
  nombre: 'suma de prefijos',
  ingles: 'prefix sum',
  variantes: ['sumas de prefijos', 'prefix sums', 'tabla de totales'],
  necesidad:
    'Se pregunta muchas veces cuánto suma un trozo de una lista que no cambia, y sumarlo cada vez obliga a volver a leerlo entero.',
  definicion:
    'Lista en la que cada sitio guarda lo que suman todos los elementos anteriores. Lo que suma un trozo es la resta de dos sitios.',
  frontera:
    'Vale para operaciones que se pueden deshacer, como la suma o el o exclusivo. El mínimo de un trozo no sale de restar dos mínimos. Y si cambia un elemento hay que corregir todas las sumas que van detrás.',
  falsosAmigos: [
    {
      palabra: 'prefijo',
      idioma: 'es',
      aclaracion: 'Aquí es el principio de una lista, desde el primer elemento hasta uno dado.',
    },
  ],
  lenguajes: {
    c: { como: 'Un bucle que arrastra el total.' },
    cpp: {
      como: '`std::partial_sum`, en `<numeric>`.',
      codigo: 'std::partial_sum(v.begin(), v.end(), t.begin())',
    },
    java: { como: '`Arrays.parallelPrefix`.', codigo: 'Arrays.parallelPrefix(v, Integer::sum)' },
    python: { como: '`itertools.accumulate`.', codigo: 'list(accumulate(v, initial=0))' },
    rust: { como: 'Con `Iterator::scan`, arrastrando el total.' },
    cuda: { como: '`thrust::exclusive_scan`, entre muchos hilos.' },
  },
  vecinos: [
    {
      termino: 'arbol-de-fenwick',
      vinculo: 'se-distingue-de',
      explicacion:
        'Esta contesta con dos lecturas y no soporta los cambios. El árbol de Fenwick hace las dos cosas en unos pocos pasos.',
    },
  ],
  citas: [
    { recurso: 'cpalg-2026-segment_tree', lugar: '«Sum queries»' },
    { recurso: 'slotin-2022-alg-12_segment_trees', lugar: 'introducción' },
  ],
});
