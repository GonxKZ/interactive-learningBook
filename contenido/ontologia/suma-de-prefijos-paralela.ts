import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'suma-de-prefijos-paralela',
  nombre: 'suma de prefijos',
  ingles: 'scan',
  variantes: ['scan', 'prefix sum', 'all-prefix-sums', 'suma de prefijos en paralelo'],
  necesidad:
    'Cada hilo necesita saber cuánto suman todos los que van antes que él, y se quiere que lo sepan todos a la vez y no uno detrás de otro.',
  definicion:
    'Dada una lista y una operación asociativa, otra lista con el mismo número de sitios en la que cada uno tiene el resultado de juntar todos los valores anteriores al suyo. Si no cuenta el propio se llama exclusiva, y si lo cuenta, inclusiva.',
  frontera:
    'La operación tiene que ser asociativa, y no hace falta que sea conmutativa, porque los valores no cambian de orden. Con números de coma flotante, el resultado depende de dónde caigan los paréntesis.',
  falsosAmigos: [
    {
      palabra: 'scan',
      idioma: 'en',
      aclaracion:
        'En una base de datos, *table scan* es leer una tabla entera buscando algo. No tiene que ver con sumar prefijos.',
    },
    {
      palabra: 'prefijo',
      idioma: 'es',
      aclaracion:
        'Aquí es el principio de una lista, los primeros elementos hasta uno dado. No hay ninguna palabra delante de la que ponerlo.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Con OpenMP se pide en el bucle, desde la versión 5.0.',
      codigo: '#pragma omp scan exclusive(total)',
    },
    cpp: {
      como: '`std::exclusive_scan` y `std::inclusive_scan`, desde C++17, admiten una política de ejecución paralela. `std::partial_sum` va siempre en orden.',
      codigo: 'std::exclusive_scan(v.begin(), v.end(), w.begin(), 0)',
    },
    java: {
      como: '`Arrays.parallelPrefix` cambia el array por sus prefijos, contando el propio.',
      codigo: 'Arrays.parallelPrefix(v, Integer::sum)',
    },
    python: {
      como: '`itertools.accumulate` la calcula en orden, en un solo hilo.',
      codigo: 'list(itertools.accumulate(v))',
    },
    rust: {
      como: '`Iterator::scan` recorre los valores en orden arrastrando un estado. No la reparte entre hilos.',
      codigo: 'v.iter().scan(0, |s, x| { *s += x; Some(*s) })',
    },
    cuda: {
      como: '`cub::DeviceScan` y `thrust::exclusive_scan` para un vector entero.',
      codigo: 'thrust::exclusive_scan(thrust::device, d, d + n, s)',
    },
  },
  vecinos: [
    {
      termino: 'reduccion-paralela',
      vinculo: 'se-distingue-de',
      explicacion: 'La reducción se queda con el total. Esta guarda todas las sumas del camino.',
    },
    {
      termino: 'suma-de-prefijos',
      vinculo: 'es-un',
      explicacion:
        'Es la misma lista de sumas que sirve para contestar consultas sobre un intervalo, calculada entre muchos hilos.',
    },
  ],
  citas: [
    { recurso: '17-1990-blelloch-prefix-sums', lugar: 'p. 36 y 38 (PDF 2 y 4)' },
    { recurso: '17-2007-harris-sengupta-owens-scan', lugar: '§39.1' },
  ],
});
