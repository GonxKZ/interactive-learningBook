import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arbol-b',
  nombre: 'árbol B',
  ingles: 'B-tree',
  variantes: ['árboles B', 'B-tree', 'B-trees', 'B-Tree', 'B-Trees'],
  necesidad:
    'Un árbol con una clave por nodo obliga a un viaje por cada comparación. Si el viaje cuesta mucho más que comparar, conviene traer muchas claves en cada uno.',
  definicion:
    'Árbol de búsqueda en el que cada nodo tiene muchas claves en orden, y un hijo más que claves. Salvo la raíz, todos están llenos por lo menos hasta la mitad, y todas las hojas quedan a la misma profundidad.',
  frontera:
    'No es un árbol binario, y la B no quiere decir «binario» ni nada que sus autores hayan explicado. Tampoco es solo para discos. Con nodos de unas pocas líneas de caché sirve igual en la memoria.',
  falsosAmigos: [
    {
      palabra: 'árbol binario',
      idioma: 'es',
      aclaracion: 'Cada nodo tiene como mucho dos hijos. Uno de estos puede tener cientos.',
    },
    {
      palabra: 'árbol B+',
      idioma: 'es',
      aclaracion:
        'Una variante que guarda todas las claves en las hojas. En las bases de datos, cuando se habla de árboles B casi siempre es esa.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No viene ninguno. SQLite y casi todas las bases de datos escriben el suyo.' },
    cpp: {
      noExiste:
        '`std::map` promete que las direcciones de sus elementos no cambian, y un árbol B no lo cumple. Abseil trae `absl::btree_map`.',
    },
    java: { noExiste: '`TreeMap` es un rojinegro.' },
    python: { noExiste: 'No viene ninguno en la biblioteca.' },
    rust: {
      como: '`BTreeMap` y `BTreeSet`.',
      codigo: 'let mut notas: BTreeMap<String, u32> = BTreeMap::new();',
    },
    cuda: { noExiste: 'No viene ninguno.' },
  },
  vecinos: [
    {
      termino: 'fallo-de-cache',
      vinculo: 'presupone',
      explicacion: 'Está hecho para que haya pocos, sean de una caché o de un disco.',
    },
    {
      termino: 'puntero',
      vinculo: 'se-implementa-con',
      explicacion: 'Cada nodo guarda la dirección de sus hijos.',
    },
  ],
  citas: [
    { recurso: 'bayer-mccreight-1970-btrees', lugar: 'pp. 111 a 114' },
    { recurso: '16_pap_1979_comer_the_ubiquitous_b_tree', lugar: 'p. 123' },
  ],
});
