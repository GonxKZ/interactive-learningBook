import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'generico',
  nombre: 'genérico',
  ingles: 'generic',
  variantes: ['genérica', 'genéricos', 'genéricas'],
  necesidad:
    'La función que da el mayor de dos enteros y la que da el mayor de dos textos son la misma, salvo por el tipo. Escribirla otra vez para cada uno es copiar, y las copias se separan en cuanto se corrige una.',
  definicion:
    'Se dice de una función o de un tipo que se escribe una vez dejando sin decir alguno de sus tipos, y que vale para todos los que se pongan después en ese hueco.',
  frontera:
    'Un parámetro de tipo `void *` o `Object` acepta cualquier cosa y no es genérico, porque por el camino se olvida qué era.',
  falsosAmigos: [
    {
      palabra: 'genérico',
      idioma: 'es',
      aclaracion:
        'En una farmacia es el que no lleva marca. En programación tampoco quiere decir «poco concreto», porque al usarlo se sabe siempre qué tipo es.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'Se imita con `void *` o con macros. `_Generic`, desde C11, elige entre varias expresiones según el tipo y no fabrica ninguna función.',
    },
    cpp: { como: 'Con plantillas.', codigo: 'template <typename T>\nT maximo(T a, T b);' },
    java: {
      como: 'Los tipos se escriben entre `<` y `>`. No valen los primitivos, como `int`, y en el programa compilado hay un único código para todos.',
      codigo: 'static <T extends Comparable<T>> T maximo(T a, T b)',
    },
    python: {
      como: 'Cualquier función acepta cualquier objeto, y los tipos se miran al ejecutar. Las anotaciones, como `def primero[T](v: list[T]) -> T`, las comprueba una herramienta aparte.',
    },
    rust: {
      como: 'Se parecen a los de C++, y hay que decir en la firma qué se le pide a cada tipo.',
      codigo: 'fn maximo<T: PartialOrd>(a: T, b: T) -> T',
    },
    cuda: { como: 'Con plantillas, que valen también para las funciones `__global__`.' },
  },
  vecinos: [
    {
      termino: 'polimorfismo-parametrico',
      vinculo: 'se-implementa-con',
      explicacion: 'Lo que la teoría llama polimorfismo paramétrico, los lenguajes lo ofrecen con genéricos.',
    },
  ],
  citas: [{ recurso: '05-1992-liskov-hopl2-history-of-clu', lugar: '§3.7, pág. 13' }],
});
