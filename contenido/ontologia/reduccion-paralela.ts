import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reduccion-paralela',
  nombre: 'reducción',
  ingles: 'parallel reduction',
  variantes: ['reducción paralela', 'parallel reduction', 'fold'],
  necesidad:
    'Muchos hilos calculan cada uno una parte y al final hace falta un solo número. Alguien tiene que juntar las partes sin que los demás se queden parados esperando su turno.',
  definicion:
    'Convertir una lista de valores en uno solo aplicando una operación entre ellos, con los paréntesis colocados de manera que muchas de esas operaciones se hagan a la vez. Con n valores son n − 1 operaciones, y por parejas bastan log₂ n vueltas, redondeando hacia arriba.',
  frontera:
    'La operación tiene que ser asociativa, y si además se cambian de sitio los valores, conmutativa. La suma en coma flotante no es asociativa: se reduce igual, pero el resultado depende de cómo caigan los paréntesis.',
  falsosAmigos: [
    {
      palabra: 'reducción',
      idioma: 'es',
      aclaracion:
        'En teoría de la computación es otra cosa: convertir un problema en otro para saber si se puede resolver.',
    },
    {
      palabra: 'fold',
      idioma: 'en',
      aclaracion:
        'En los lenguajes funcionales, *fold* recorre la lista en orden, de un extremo al otro. Si la operación no es asociativa, no se puede repartir.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La norma de C no trae ninguna. Con OpenMP se pide delante del bucle.',
      codigo: '#pragma omp parallel for reduction(+ : total)',
    },
    cpp: {
      como: '`std::reduce`, desde C++17, puede agrupar y cambiar el orden. `std::accumulate` va siempre de izquierda a derecha.',
      codigo: 'std::reduce(std::execution::par, v.begin(), v.end(), 0)',
    },
    java: {
      como: 'Los flujos paralelos la hacen con `reduce` o con `sum`. La operación que se les da tiene que ser asociativa.',
      codigo: 'IntStream.of(v).parallel().sum()',
    },
    python: {
      noExiste:
        '`functools.reduce` recorre la lista en orden y en un solo hilo. Las reducciones paralelas vienen de fuera, con bibliotecas como NumPy o CuPy.',
    },
    rust: {
      noExiste:
        '`Iterator::reduce` recorre los valores en orden y en un solo hilo. Para repartirla se suele usar la biblioteca Rayon.',
    },
    cuda: {
      como: '`cub::DeviceReduce` y `thrust::reduce` reducen un vector entero. Dentro de un warp, `__reduce_add_sync` suma los 32 carriles.',
      codigo: 'thrust::reduce(thrust::device, d, d + n, 0)',
    },
  },
  vecinos: [
    {
      termino: 'reduccion',
      vinculo: 'se-distingue-de',
      explicacion: 'Comparten el nombre. La otra convierte un problema en otro y no junta valores.',
    },
    {
      termino: 'barrera-de-bloque',
      vinculo: 'se-implementa-con',
      explicacion: 'Cada vuelta del árbol recoge lo que otros hilos han escrito en la anterior.',
    },
    {
      termino: 'reproducibilidad-numerica',
      vinculo: 'se-distingue-de',
      explicacion:
        'Con coma flotante, dos reducciones correctas de los mismos datos pueden dar bits distintos.',
    },
  ],
  citas: [
    { recurso: '17-2007-harris-reduction-cuda', lugar: 'p. 2 a 5 y 29' },
    { recurso: '17-2025-stanford-cs149-dataparallel', lugar: 'p. 2' },
  ],
});
