import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'orden-debil-estricto',
  nombre: 'orden débil estricto',
  ingles: 'strict weak ordering',
  variantes: ['strict weak ordering', 'strict weak order', 'órdenes débiles estrictos'],
  necesidad:
    'Un algoritmo que ordena no mira todas las parejas. Deduce unas de otras, y para eso las respuestas del comparador no se pueden contradecir.',
  definicion:
    'Lo que tiene que cumplir un comparador que dice si `a` va antes que `b`. Nadie va antes que sí mismo, y tanto «va antes que» como «empata con» pasan de uno a otro: si `a` empata con `b` y `b` con `c`, `a` empata con `c`.',
  frontera:
    'Débil quiere decir que puede haber empates entre cosas distintas. Un `<=` no lo cumple, porque dice que cada uno va antes que sí mismo.',
  falsosAmigos: [
    {
      palabra: 'orden total',
      idioma: 'es',
      aclaracion:
        'No deja empates entre elementos distintos. Todo orden total estricto es también un orden débil estricto.',
    },
    {
      palabra: 'orden parcial',
      idioma: 'es',
      aclaracion: 'Deja parejas que no se pueden comparar, y no poder comparar no pasa de uno a otro.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La función que recibe `qsort` devuelve un entero, y un cero es un empate. No puede contradecirse.',
    },
    cpp: {
      como: 'Lo piden `std::sort`, `std::map` y todo lo que recibe un `Compare`.',
      codigo: '[](int a, int b) { return a < b; }',
    },
    java: {
      como: '`compareTo` devuelve un entero, y un cero es un empate.',
    },
    python: {
      como: 'Se usa el `<` de los elementos o de lo que devuelva `key`. Con un NaN en la lista tampoco sale en orden.',
    },
    rust: {
      como: 'El tipo tiene que ser `Ord`, y `f64` no lo es.',
      codigo: 'v.sort_by(f64::total_cmp);',
    },
    cuda: {
      como: 'Lo piden los comparadores de Thrust, que imitan a los de C++.',
    },
  },
  vecinos: [
    {
      termino: 'ordenacion-estable',
      vinculo: 'se-distingue-de',
      explicacion: 'El orden débil dice quiénes empatan. La estabilidad, qué se hace con ellos.',
    },
    {
      termino: 'nan',
      vinculo: 'se-distingue-de',
      explicacion: 'Con un NaN en la lista, el `<` de los `float` no lo cumple.',
    },
  ],
  citas: [
    {
      recurso: '08-spec-2026-eel-alg-sorting',
      lugar: '[alg.sorting.general], párr. 3 y 4',
    },
  ],
});
