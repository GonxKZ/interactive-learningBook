import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arbol-binario-de-busqueda',
  nombre: 'árbol binario de búsqueda',
  ingles: 'binary search tree',
  variantes: [
    'árboles binarios de búsqueda',
    'árbol de búsqueda',
    'árboles de búsqueda',
    'binary search tree',
    'BST',
  ],
  necesidad:
    'En un array ordenado se busca deprisa, y meter una clave en medio obliga a mover todas las de detrás. En una lista se mete sin mover nada, y no hay manera de saltar a la mitad.',
  definicion:
    'Conjunto de nodos en el que cada uno tiene una clave y como mucho dos hijos. Las claves que cuelgan a la izquierda de un nodo son menores que la suya y las que cuelgan a la derecha, mayores.',
  frontera:
    'La regla habla de todo lo que cuelga, y no solo de los dos hijos. Tampoco dice nada de la forma. Un árbol en el que cada nodo tiene un solo hijo la cumple, y buscar en él es recorrer una lista.',
  falsosAmigos: [
    {
      palabra: 'montículo',
      idioma: 'es',
      aclaracion:
        'También es un árbol binario con claves, y su regla compara a cada nodo con sus hijos sin distinguir izquierda de derecha. Sirve para sacar la menor, y no para buscar otra.',
    },
    {
      palabra: 'búsqueda binaria',
      idioma: 'es',
      aclaracion:
        'Es la que se hace en un array ordenado partiéndolo por la mitad. El árbol guarda esas mitades en punteros.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'La biblioteca del lenguaje no trae ninguno. POSIX añade `tsearch`, y lo corriente es escribirlo.',
    },
    cpp: {
      como: '`std::map` y `std::set` guardan las claves en orden. En libstdc++ son un árbol rojinegro.',
      codigo: 'std::map<int, std::string> nombres;',
    },
    java: { como: '`TreeMap` y `TreeSet`, que son rojinegros.' },
    python: {
      noExiste:
        'No viene ninguno. Para tener las claves en orden se suele usar una lista ordenada con `bisect`.',
    },
    rust: { como: '`BTreeMap` y `BTreeSet`. Guardan varias claves en cada nodo.' },
    cuda: { noExiste: 'Se escribe a mano, y casi siempre en un array y sin punteros.' },
  },
  vecinos: [
    {
      termino: 'puntero',
      vinculo: 'se-implementa-con',
      explicacion: 'Cada nodo guarda la dirección de sus dos hijos.',
    },
    {
      termino: 'invariante',
      vinculo: 'presupone',
      explicacion:
        'El orden entre un nodo y lo que cuelga de él se cumple antes y después de cada operación.',
    },
  ],
  citas: [{ recurso: 'mit-6006-2020-lec06', lugar: 'p. 4' }],
});
