import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'metaprogramacion-con-plantillas',
  nombre: 'metaprogramación con plantillas',
  ingles: 'template metaprogramming',
  variantes: ['metaprograma', 'metaprogramación'],
  necesidad:
    'Hay cuentas y decisiones que se podrían hacer una sola vez, al compilar, y durante años el lenguaje no tuvo otra manera de pedirlo.',
  definicion:
    'Escribir programas que ejecuta el compilador mientras rellena plantillas. Los datos son tipos y constantes, los bucles son plantillas que se piden a sí mismas y los casos, especializaciones.',
  frontera:
    'Para calcular un número, hoy se usa una función `constexpr`. Las plantillas se siguen usando para fabricar tipos.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'Las macros sustituyen texto, y no calculan con tipos.' },
    cpp: {
      como: 'Con especializaciones y recursión.',
      codigo: 'template <int N> struct F { … F<N - 1>::valor … };',
    },
    java: { noExiste: 'Se genera código con un procesador de anotaciones, que es otro programa.' },
    python: { noExiste: 'Las clases se fabrican al ejecutar.' },
    rust: { como: 'Las macros generan código, y las funciones `const` calculan al compilar.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'especializacion-explicita',
      vinculo: 'se-implementa-con',
      explicacion: 'Es donde se para la cuenta.',
    },
    {
      termino: 'funcion-constexpr',
      vinculo: 'se-distingue-de',
      explicacion: 'Una función corriente, con sus bucles y sus variables, que puede ejecutar el compilador.',
    },
  ],
  citas: [
    { recurso: '08-paper-1995-veldhuizen-template-metaprograms', lugar: '«Compile-time programs»' },
    { recurso: '08-paper-2003-veldhuizen-turing-complete', lugar: '«Abstract»' },
  ],
});
