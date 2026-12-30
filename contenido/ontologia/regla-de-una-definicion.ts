import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'regla-de-una-definicion',
  nombre: 'regla de una definición',
  ingles: 'one-definition rule',
  variantes: ['ODR', 'regla de una sola definición'],
  necesidad:
    'Un tipo tiene que estar escrito en cada archivo que lo usa, y se compilan por separado. Si dos lo escriben distinto, cada parte del programa entiende otra cosa y nadie lo ve.',
  definicion:
    'La exigencia de C++ de que cada función y cada variable se definan una sola vez en todo el programa, y de que lo que sí puede repetirse, como los tipos, las plantillas y las funciones `inline`, se escriba igual y signifique lo mismo en todas partes.',
  frontera:
    'Obliga a quien escribe el programa. Al compilador casi nunca le obliga a avisar, porque no ve los demás archivos. Que un programa se enlace no quiere decir que la cumpla.',
  falsosAmigos: [
    {
      palabra: 'multiple definition',
      idioma: 'en',
      aclaracion:
        'Es el error del enlazador cuando dos objetos definen la misma función corriente. Solo descubre ese caso, el de lo que no se podía repetir.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Una función o una variable con [[enlace]] externo se define una vez. De los tipos, la norma pide que sean compatibles en los archivos que los comparten.',
    },
    cpp: { como: 'Es donde tiene este nombre, y ocupa un apartado de la norma.' },
    java: {
      noExiste:
        'Cada clase está en un solo `.class` que usan todos. Si hay dos con el mismo nombre en la ruta de búsqueda, cada cargador de clases coge el primero que encuentra.',
    },
    python: { noExiste: 'Definir algo otra vez es cambiarlo desde ese momento.' },
    rust: {
      noExiste:
        'El compilador lee entero cada *crate*, y los tipos de dos versiones de una misma biblioteca son para él tipos distintos.',
    },
    cuda: { como: 'La de C++.' },
  },
  vecinos: [
    {
      termino: 'enlace',
      vinculo: 'presupone',
      explicacion:
        'Lo que tiene enlace interno es distinto en cada archivo, así que dos archivos pueden repetir el nombre.',
    },
    {
      termino: 'decoracion-de-nombres',
      vinculo: 'se-distingue-de',
      explicacion:
        'Decorar descubre que dos archivos no están de acuerdo en los parámetros de una función. Lo que hay dentro de un tipo no lo ve.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.3, párr. 14' },
    { recurso: '06-2026-itanium-cxx-abi', lugar: '§1.1' },
  ],
});
