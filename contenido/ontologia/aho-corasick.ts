import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'aho-corasick',
  nombre: 'Aho-Corasick',
  ingles: 'Aho–Corasick algorithm',
  variantes: ['algoritmo de Aho y Corasick', 'autómata de Aho-Corasick'],
  necesidad: 'Buscar mil palabras una a una es leer el texto mil veces.',
  definicion:
    'Búsqueda de muchos patrones en una sola pasada. Se juntan en un [[arbol-radix|trie]], y cada nodo guarda a cuál hay que ir cuando la letra siguiente no tiene por dónde bajar.',
  frontera:
    'El tiempo no depende de cuántos patrones haya, salvo por la memoria que ocupa el árbol. Cuando no cabe en la caché, cada letra cuesta más.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'funcion-de-fallo',
      vinculo: 'se-implementa-con',
      explicacion: 'Con un solo patrón, el árbol es una fila y los enlaces son la función de fallo.',
    },
    {
      termino: 'arbol-radix',
      vinculo: 'se-implementa-con',
      explicacion: 'Los patrones que empiezan igual comparten camino.',
    },
    {
      termino: 'automata-finito',
      vinculo: 'es-un',
      explicacion: 'Cada nodo es un estado, y lo que se ha leído es el camino hasta él.',
    },
  ],
  citas: [{ recurso: 'knuth-morris-pratt-1977-kmp', lugar: 'p. 9' }],
});
