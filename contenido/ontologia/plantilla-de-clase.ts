import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'plantilla-de-clase',
  nombre: 'plantilla de clase',
  ingles: 'class template',
  variantes: ['plantillas de clase', 'class template', 'class templates'],
  necesidad:
    'Una lista de enteros y una de textos hacen lo mismo con cosas de distinto tamaño. Nadie quiere escribirla dos veces, y el compilador necesita saber cuál de las dos tiene delante.',
  definicion:
    'Una [[plantilla]] de la que salen clases, una por cada juego de argumentos. De `std::vector` salen `std::vector<int>` y `std::vector<long>`, que son dos tipos sin parentesco.',
  frontera:
    'La plantilla no es un tipo. No se puede tener una variable de tipo `std::vector` sin decir de qué.',
  falsosAmigos: [
    {
      palabra: 'template class',
      idioma: 'en',
      aclaracion:
        'Hay quien lo dice al revés. En inglés, *class template* es la plantilla, y *template class*, si acaso, una de las clases que salen de ella.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se escribe una `struct` para cada tipo, o se guardan `void *`.' },
    cpp: {
      como: '`template` y los huecos, delante de una clase.',
      codigo: 'template <typename T>\nclass Caja;',
    },
    java: {
      noExiste: 'Una clase genérica, como `List<T>`, es una sola clase al ejecutar, sea cual sea `T`.',
    },
    python: { noExiste: 'Una lista guarda objetos de cualquier clase.' },
    rust: { como: 'Un `struct` o un `enum` genérico.', codigo: 'struct Caja<T> { valor: T }' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    { termino: 'plantilla', vinculo: 'es-un', explicacion: 'De esta salen clases.' },
    {
      termino: 'plantilla-de-funcion',
      vinculo: 'se-distingue-de',
      explicacion: 'De la otra salen funciones, y sus argumentos casi nunca se escriben.',
    },
    {
      termino: 'miembro-estatico',
      vinculo: 'se-distingue-de',
      explicacion: 'Cada clase que sale de la plantilla tiene los suyos.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.7.2.1, párr. 1' }],
});
