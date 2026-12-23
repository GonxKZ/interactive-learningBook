import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'adaptador-de-rango',
  nombre: 'adaptador de rango',
  ingles: 'range adaptor',
  variantes: ['adaptadores de rango', 'adaptadores de rangos', 'adaptador'],
  necesidad:
    'Filtrar, transformar y quedarse con los primeros son tres cosas que se combinan de muchas maneras. Escribir una función para cada combinación no se acaba nunca.',
  definicion:
    'Una función que recibe un [[rango]] y devuelve una [[vista]] de él. Los de C++ están en `std::views`, y se encadenan con `|`.',
  frontera:
    'Llamarlo no recorre nada. Lo que hace es construir un objeto pequeño, y el trabajo llega cuando alguien recorre la vista.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'Se escribe el bucle.' },
    cpp: { como: '`v | f(x)` es lo mismo que `f(v, x)`.', codigo: 'v | std::views::take(3)' },
    java: { como: 'Los métodos intermedios de un `Stream`, como `filter`, `map` y `limit`.' },
    python: { como: 'Las funciones de `itertools`, como `islice` y `chain`.' },
    rust: { como: 'Los métodos de `Iterator` que devuelven otro iterador, como `take`.' },
    cuda: { noExiste: 'Se escribe en el kernel.' },
  },
  vecinos: [{ termino: 'vista', vinculo: 'presupone', explicacion: 'Es lo que devuelve.' }],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§26.7.1, párrs. 1 a 3; §26.7.2' }],
});
