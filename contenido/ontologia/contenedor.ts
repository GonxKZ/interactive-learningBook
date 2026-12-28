import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'contenedor',
  nombre: 'contenedor',
  ingles: 'container',
  variantes: ['contenedores'],
  necesidad:
    'Un programa guarda muchas cosas del mismo tipo, y hay que decidir dónde están, quién pide la memoria y quién la libera.',
  definicion:
    'Un objeto que guarda otros, se encarga de su memoria y dice dónde empiezan y dónde acaban. En C++, `std::vector`, `std::list` y `std::map` son contenedores.',
  frontera:
    'Un array de C no lo es, porque no tiene `begin()` ni sabe crecer. Los algoritmos lo aceptan igual, y la norma describe `std::array` para tener uno que sí lo sea.',
  falsosAmigos: [
    {
      palabra: 'contenedor',
      idioma: 'es',
      aclaracion:
        'También se llama contenedor a un proceso aislado con sus propios archivos, como los de Docker. No tiene nada que ver.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Hay arrays. Lo demás se escribe a mano o se trae de una biblioteca.' },
    cpp: { como: 'Plantillas de la biblioteca estándar.', codigo: 'std::vector<int> v{5, 3, 9, 1};' },
    java: { como: 'Las colecciones, como `ArrayList` y `HashMap`. Guardan referencias a objetos.' },
    python: { como: '`list`, `dict`, `set` y `tuple`, que están en el lenguaje.' },
    rust: { como: 'Las colecciones de `std::collections`, y `Vec`.' },
    cuda: {
      noExiste:
        'La biblioteca de contenedores no se puede usar dentro de un kernel. Se trabaja con punteros a memoria pedida antes.',
    },
  },
  vecinos: [
    {
      termino: 'iterador',
      vinculo: 'se-distingue-de',
      explicacion: 'El contenedor tiene los elementos, y el iterador solo dice por dónde vas.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§24.2.2.2' },
    { recurso: '08-paper-1995-stepanov-lee-stl', lugar: '§8, y §2, pág. 3' },
  ],
});
