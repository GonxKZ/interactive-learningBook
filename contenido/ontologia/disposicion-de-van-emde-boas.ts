import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'disposicion-de-van-emde-boas',
  nombre: 'disposición de van Emde Boas',
  ingles: 'van Emde Boas layout',
  variantes: ['disposiciones de van Emde Boas', 'van Emde Boas layout'],
  necesidad:
    'Una búsqueda pasa por un nodo de cada piso. Si se guardan por pisos, casi todos están en bloques distintos, y no se sabe cuánto va a medir el bloque.',
  definicion:
    'Manera de guardar un árbol en la memoria. Se corta por la mitad de la altura, se guarda seguido el trozo de arriba y detrás, uno a uno, los de abajo, y dentro de cada trozo se hace lo mismo.',
  frontera:
    'Es un orden, y no una clase de árbol. Los nodos y las búsquedas son los de siempre. No es el [[arbol-de-van-emde-boas|árbol de van Emde Boas]], al que solo se parece en que parte por la mitad.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'algoritmo-que-no-conoce-la-cache',
      vinculo: 'parte-de',
      explicacion: 'Buscar en un árbol guardado así toca pocos bloques, midan lo que midan.',
    },
    {
      termino: 'arbol-de-van-emde-boas',
      vinculo: 'se-distingue-de',
      explicacion:
        'Aquel es una estructura para números enteros. Esto es dónde se pone cada nodo de un árbol.',
    },
  ],
  citas: [{ recurso: 'bender-demaine-2005-cobtree', lugar: 'p. 4' }],
});
