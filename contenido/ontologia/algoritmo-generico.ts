import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'algoritmo-generico',
  nombre: 'algoritmo genérico',
  ingles: 'generic algorithm',
  variantes: ['algoritmos genéricos'],
  necesidad:
    'Ordenar números en un array y ordenar nombres en un array es el mismo procedimiento. Sin algo que lo exprese, se escribe dos veces.',
  definicion:
    'Un algoritmo escrito sin decir de qué tipo son los datos ni cómo están guardados. Dice qué operaciones necesita, y vale para todo lo que las tenga.',
  frontera:
    'Cada uno pide lo mínimo para ser rápido, y no lo mínimo para funcionar. Por eso no todos admiten todos los contenedores.',
  falsosAmigos: [],
  lenguajes: {
    c: { como: '`qsort` y `bsearch`, que reciben bytes y una función para compararlos.' },
    cpp: {
      como: 'Plantillas de función que reciben iteradores.',
      codigo: 'std::find(v.begin(), v.end(), 9);',
    },
    java: { como: 'Los métodos de `Collections`, como `sort`, que piden una `List`.' },
    python: { como: '`sorted`, `min` o `sum`, que aceptan cualquier cosa que se pueda recorrer.' },
    rust: { como: 'Métodos de `Iterator`, y métodos de las porciones, como `sort`.' },
    cuda: { como: 'Thrust tiene los mismos algoritmos y los ejecuta en la tarjeta.' },
  },
  vecinos: [
    { termino: 'iterador', vinculo: 'presupone', explicacion: 'En C++ es lo que recibe.' },
    {
      termino: 'plantilla',
      vinculo: 'se-implementa-con',
      explicacion: 'El compilador escribe una versión para cada tipo de iterador.',
    },
  ],
  citas: [
    { recurso: '08-paper-1988-musser-stepanov-generic-programming', lugar: '§1, pág. 1' },
    { recurso: '08-paper-1995-stepanov-lee-stl', lugar: '§2, pág. 3' },
  ],
});
