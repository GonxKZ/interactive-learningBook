import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'iterador',
  nombre: 'iterador',
  ingles: 'iterator',
  variantes: ['iteradores'],
  necesidad:
    'Un array se recorre sumando uno a un puntero, y una lista, siguiendo un enlace. Un algoritmo que quiera servir para los dos necesita una sola manera de decir «el siguiente».',
  definicion:
    'Un objeto que señala un sitio de una secuencia y que se usa como un puntero, con `*` para llegar al elemento y `++` para pasar al siguiente.',
  frontera:
    'No sabe si se ha acabado. Para eso hace falta otro que señale el final. Tampoco mantiene vivo el contenedor, y puede quedarse señalando un sitio que ya no existe.',
  falsosAmigos: [
    {
      palabra: 'iterator',
      idioma: 'en',
      aclaracion:
        'En Java y en Python un iterador lleva dentro el final, y se le pregunta si queda algo. En C++ eso lo sabe la pareja.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Un puntero a un elemento de un array hace ese papel.',
      codigo: 'for (int *p = a; p != a + 4; ++p) {}',
    },
    cpp: { como: 'Lo dan `begin()` y `end()`.', codigo: 'for (auto i = v.begin(); i != v.end(); ++i) {}' },
    java: { como: '`Iterator<E>`, con `hasNext()` y `next()`.' },
    python: { como: 'Un objeto con `__next__`, que lanza `StopIteration` al acabar.' },
    rust: { como: 'Lo que cumple `Iterator`. `next()` devuelve `Some(x)` o `None`.' },
    cuda: { como: 'Los punteros. Thrust, la biblioteca de NVIDIA, sí tiene iteradores.' },
  },
  vecinos: [],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§25.3.1, párrs. 1 y 2' },
    { recurso: '08-paper-1995-stepanov-lee-stl', lugar: '§5, pág. 6' },
  ],
});
