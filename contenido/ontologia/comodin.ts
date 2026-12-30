import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'comodin',
  nombre: 'comodín',
  ingles: 'wildcard',
  variantes: ['comodines', 'wildcards'],
  necesidad:
    'Un método que suma números debería valer para una lista de enteros, y una `List<Integer>` no es una `List<Number>`.',
  definicion:
    'La interrogación en el sitio de un argumento de tipo. `List<? extends Number>` es una lista de un tipo que no se dice y que es un `Number`, y `List<? super Integer>`, una en la que cabe un `Integer`.',
  frontera:
    'Con `extends` se saca y no se mete. Con `super` se mete, y lo que se saca es un `Object`. Donde haya que hacer las dos cosas, un comodín estorba.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No tiene tipos con parámetros.' },
    cpp: {
      noExiste: 'Se escribe una plantilla que valga para todos, y si hace falta se le ponen condiciones.',
    },
    java: {
      como: 'Se escribe donde se usa el tipo, en un parámetro o en una variable.',
      codigo: 'static double suma(List<? extends Number> v)',
    },
    python: {
      como: 'Lo dice quien declara la clase. `Sequence` admite una de algo más concreto y `list` no.',
    },
    rust: { noExiste: 'Se usa un parámetro con sus límites, `fn suma<T: Into<f64>>(v: &[T])`.' },
    cuda: { noExiste: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'requisito-de-subtipo',
      vinculo: 'presupone',
      explicacion: 'Que algo valga donde se pide otra cosa es lo que el comodín concede o niega.',
    },
  ],
  citas: [{ recurso: '09-2026-jls27', lugar: '§4.5.1, pp. 75 a 77' }],
});
