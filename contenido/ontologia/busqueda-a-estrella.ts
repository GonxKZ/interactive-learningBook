import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'busqueda-a-estrella',
  nombre: 'búsqueda A*',
  ingles: 'A* search',
  variantes: ['A*', 'A estrella', 'A* search'],
  necesidad: 'Para ir a un sitio que está al este, Dijkstra mira igual de lejos hacia el oeste.',
  definicion:
    'Dijkstra con una pista. La cola se ordena por lo que se lleva recorrido más un cálculo de lo que falta hasta el destino.',
  frontera:
    'El cálculo tiene que quedarse corto o acertar. Si se pasa, el camino que da puede no ser el mejor, y nada lo indica.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'algoritmo-de-dijkstra',
      vinculo: 'es-un',
      explicacion: 'Es el mismo con los costes cambiados.',
    },
  ],
  citas: [
    {
      recurso: 'mehlhorn-sanders-2007-toolbox',
      lugar: 'pp. 208 y 209',
    },
  ],
});
