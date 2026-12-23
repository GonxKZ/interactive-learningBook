import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'clase-de-tipos',
  nombre: 'clase de tipos',
  ingles: 'type class',
  variantes: ['clases de tipos', 'type class', 'type classes', 'typeclass'],
  necesidad:
    'Una función que calcula el cuadrado de un número sirve para enteros y para reales, y no para textos. Decir que vale para cualquier tipo es mentira, y escribirla dos veces es lo que se quería evitar.',
  definicion:
    'Un conjunto de operaciones con nombre, y la lista de [[tipo|tipos]] que las tienen. Una función puede pedir que su tipo esté en la lista y usar esas operaciones sin saber cuál es.',
  frontera:
    'No tiene que ver con las clases de los objetos. Aquí los que pertenecen a una clase son tipos y no valores. Puede traer operaciones ya escritas, que se apoyan en las que pone cada tipo. Se puede añadir a la lista un tipo que ya existía, sin tocarlo.',
  falsosAmigos: [
    {
      palabra: 'clase',
      idioma: 'es',
      aclaracion:
        'La de los lenguajes con objetos dice cómo es un objeto y sirve para crearlo. Lo más parecido a una clase de tipos es una interfaz.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se pasa a mano una tabla con las funciones, que es lo que hay debajo.' },
    cpp: {
      como: 'Los conceptos de C++20 piden que un tipo tenga ciertas operaciones, sin que nadie tenga que apuntarlo en ninguna lista.',
      codigo: 'template <std::totally_ordered T> T mayor(T a, T b);',
    },
    java: {
      como: 'Una interfaz con un parámetro se le acerca. La tiene que declarar la propia clase, y una de otro no se puede añadir.',
      codigo: '<T extends Comparable<T>> T mayor(T a, T b)',
    },
    python: { noExiste: 'Si el objeto tiene el método, vale, y se averigua al llamarlo.' },
    rust: {
      como: 'Se llama *trait*.',
      codigo: 'trait Numero { fn por(self, otro: Self) -> Self; }\nimpl Numero for i64 { /* … */ }',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'polimorfismo-parametrico',
      vinculo: 'presupone',
      explicacion: 'La función sigue siendo una para todos los tipos de la lista.',
    },
    {
      termino: 'tabla-de-operaciones',
      vinculo: 'se-implementa-con',
      explicacion: 'Lo que recibe la función es la tabla con las operaciones del tipo que ha tocado.',
    },
  ],
  citas: [
    { recurso: '05-1989-wadler-blott-how-to-make-adhoc-polymorphism-less-adhoc', lugar: '§3, pp. 3 y 4' },
    { recurso: '05-2007-hudak-et-al-hopl3-history-of-haskell', lugar: '§6.1, p. 17' },
  ],
});
