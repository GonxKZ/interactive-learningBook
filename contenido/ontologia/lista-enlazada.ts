import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'lista-enlazada',
  nombre: 'lista enlazada',
  ingles: 'linked list',
  variantes: ['listas enlazadas', 'lista doblemente enlazada'],
  necesidad:
    'En un array, meter un elemento en medio obliga a correr a todos los que van detrás, y mudarlo cambia de dirección a todos. Hay programas que ya tienen localizado un elemento y necesitan quitarlo o ponerle otro al lado sin tocar a los demás.',
  definicion:
    'Secuencia en la que cada elemento está en un trozo de memoria propio, el nodo, junto con la dirección del nodo siguiente. Si guarda también la del anterior, es doblemente enlazada.',
  frontera:
    'Meter y quitar cuestan un tiempo constante cuando ya se tiene el nodo. Llegar a una posición cuesta tantas lecturas como nodos haya por delante, y ninguna puede empezar hasta que acaba la anterior.',
  falsosAmigos: [
    {
      palabra: 'list',
      idioma: 'en',
      aclaracion:
        'La `list` de Python es un vector dinámico de referencias. La `std::list` de C++ sí es una lista doblemente enlazada.',
    },
    {
      palabra: 'enlace',
      idioma: 'es',
      aclaracion:
        'El [[enlace]] del compilador une los nombres de varios archivos objeto. Los de una lista son punteros.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se escribe a mano, con un puntero al siguiente dentro de la propia estructura.',
      codigo: 'struct nodo {\n    long dato;\n    struct nodo *siguiente;\n};',
    },
    cpp: {
      como: '`std::list` es doblemente enlazada y `std::forward_list` solo guarda el siguiente. Insertar en ellas no invalida ningún iterador.',
      codigo: 'std::list<long> l{10, 30};\nl.insert(std::next(l.begin()), 20);',
    },
    java: {
      como: '`java.util.LinkedList` es doblemente enlazada. Cada elemento es un objeto aparte, al que el nodo apunta.',
    },
    python: {
      noExiste:
        'La biblioteca estándar no trae ninguna para usar tal cual. `list` es un vector dinámico, y `collections.deque` une bloques de elementos con punteros.',
    },
    rust: {
      como: '`std::collections::LinkedList` es doblemente enlazada. Su documentación aconseja usar casi siempre `Vec` o `VecDeque`.',
    },
    cuda: {
      noExiste:
        'No hay ninguna en la biblioteca, y cada hilo de la GPU que siguiera una esperaría a la memoria en cada salto. Se guardan los elementos en arrays y se señalan con índices.',
    },
  },
  vecinos: [
    {
      termino: 'vector-dinamico',
      vinculo: 'alternativa-a',
      explicacion:
        'El vector los guarda seguidos y se muda entero de vez en cuando. La lista no mueve a nadie y paga dos punteros y una cabecera por cada elemento.',
    },
    {
      termino: 'persecucion-de-punteros',
      vinculo: 'se-distingue-de',
      explicacion: 'La lista es la estructura. Perseguir punteros es lo que hay que hacer para recorrerla.',
    },
  ],
  citas: [
    { recurso: 'mit-6006-2020-lec02', lugar: 'p. 3' },
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§23.3.11' },
    { recurso: 'morin-ods-2015', lugar: '§3.2' },
  ],
});
