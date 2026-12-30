import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'adyacencia-sin-indice',
  nombre: 'adyacencia sin índice',
  ingles: 'index-free adjacency',
  variantes: [],
  necesidad:
    'En una red de amigos, casi todas las preguntas van de una persona a sus vecinas, y de ellas a las suyas. Buscar cada paso en un índice cuesta más cuanta más gente haya.',
  definicion:
    'Guardar en cada nodo de un grafo dónde están sus aristas, y en cada arista dónde están sus dos nodos. Dar un paso es seguir un puntero, y cuesta lo mismo con cien nodos que con cien millones.',
  frontera:
    'Solo ahorra una vez que se está dentro. Para encontrar el primer nodo sigue haciendo falta un índice. Y si el grafo no cabe en la memoria, seguir un puntero puede ser leer otra página.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'puntero',
      vinculo: 'se-implementa-con',
      explicacion: 'Si el grafo está en la memoria, dar un paso es leer uno.',
    },
    {
      termino: 'localidad',
      vinculo: 'se-distingue-de',
      explicacion: 'Que el puntero esté a mano no quiere decir que lo que señala esté cerca.',
    },
  ],
  citas: [{ recurso: '16_lib_2016_aosa_500l_dagoba_graph_database', lugar: '«Performance»' }],
});
