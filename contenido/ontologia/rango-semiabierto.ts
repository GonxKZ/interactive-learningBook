import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'rango-semiabierto',
  nombre: 'rango semiabierto',
  ingles: 'half-open range',
  variantes: ['rangos semiabiertos'],
  necesidad:
    'Para decir qué trozo se ordena hacen falta dos sitios. Si el segundo fuera el último elemento, no habría manera de señalar un trozo vacío.',
  definicion:
    'Un trozo de una secuencia dado por dos posiciones, en el que la primera entra y la segunda no. Se escribe `[i, j)`.',
  frontera:
    'La segunda posición no tiene por qué señalar un elemento. Al final de un contenedor no hay nada, y leer ahí es un error.',
  falsosAmigos: [
    {
      palabra: 'rango',
      idioma: 'es',
      aclaracion: 'A secas, un rango es en C++20 cualquier cosa que tenga principio y final.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Un puntero al principio y otro a uno después del último, que el lenguaje deja calcular y no leer.',
    },
    cpp: { como: 'La pareja que reciben los algoritmos.', codigo: 'std::sort(v.begin(), v.end());' },
    java: { como: '`lista.subList(desde, hasta)` y `Arrays.sort(a, desde, hasta)` no incluyen `hasta`.' },
    python: { como: 'Los cortes y `range`.', codigo: 'v[0:3]  # tres elementos' },
    rust: { como: '`0..3` no incluye el 3, y `0..=3`, sí.' },
    cuda: { como: 'Como en C.' },
  },
  vecinos: [{ termino: 'iterador', vinculo: 'presupone', explicacion: 'Las dos posiciones son iteradores.' }],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§25.3.1, párrs. 7 a 9' },
    { recurso: '08-paper-1995-stepanov-lee-stl', lugar: '§5, págs. 6 y 7' },
  ],
});
